using FTELMarket.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace FTELMarket.Outbox;

/// <summary>
/// Service d'arriere-plan qui traite les messages de l'outbox.
/// Enregistre via AddHostedService : c'est un SINGLETON, demarre avec l'application et vivant aussi longtemps
/// qu'elle. Il ne recoit donc pas le DbContext (scoped) dans son constructeur, mais une fabrique de scopes
/// (a vous d'expliquer pourquoi en Q11).
/// </summary>
public class OutboxProcessor(
    IServiceScopeFactory scopeFactory,
    IOutboxNotifier notifier,
    IOptions<OutboxSettings> options,
    TimeProvider timeProvider,
    ILogger<OutboxProcessor> logger) : BackgroundService
{
    // On tronque le message d'erreur pour ne jamais faire echouer l'enregistrement du statut a cause d'une
    // erreur trop longue pour la colonne.
    private const int MaxErrorLength = 2000;

    private readonly OutboxSettings settings = options.Value;

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await ReleaseInterruptedMessagesAsync(stoppingToken);

        // Un passage immediat au demarrage, puis un passage a chaque intervalle.
        using var timer = new PeriodicTimer(settings.PollingInterval, timeProvider);

        do
        {
            // Une exception qui sortirait de ExecuteAsync arreterait TOUTE l'application (comportement par
            // defaut depuis .NET 6). On la journalise et on retente au passage suivant.
            try
            {
                await ProcessPendingMessagesAsync(stoppingToken);
            }
            catch (Exception exception) when (exception is not OperationCanceledException)
            {
                logger.LogError(exception, "Le traitement de l'outbox a échoué.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    /// <summary>
    /// Appelee une seule fois, au demarrage. Dans quelle situation un message peut-il etre « Processing » a ce
    /// moment-la ? (Q12)
    /// </summary>
    private async Task ReleaseInterruptedMessagesAsync(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<FtelMarketDbContext>();

        // ExecuteUpdateAsync : un seul UPDATE en base, sans charger les entites (rappel TP 3).
        var releasedCount = await context.OutboxMessages
            .Where(message => message.Status == OutboxMessageStatus.Processing)
            .ExecuteUpdateAsync(setters => setters.SetProperty(message => message.Status, OutboxMessageStatus.Pending), cancellationToken);

        if (releasedCount > 0)
        {
            logger.LogWarning("{ReleasedCount} message(s) interrompu(s) lors du dernier arrêt remis en attente.", releasedCount);
        }
    }

    private async Task ProcessPendingMessagesAsync(CancellationToken cancellationToken)
    {
        // Un scope par passage : DbContext neuf et handlers neufs, tous disposes a la fin du using.
        using var scope = scopeFactory.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<FtelMarketDbContext>();
        // Chaque handler declare le type de message qu'il sait traiter. Ajouter un nouveau type de message =
        // enregistrer un nouveau handler dans Program.cs, sans modifier ce service.
        var handlers = scope.ServiceProvider.GetServices<IOutboxMessageHandler>()
            .ToDictionary(handler => handler.MessageType);

        // Les messages en echec sont repris au passage suivant.
        var messages = await context.OutboxMessages
            .Where(message => message.Status == OutboxMessageStatus.Pending || message.Status == OutboxMessageStatus.Failed)
            .OrderBy(message => message.CreatedAt)
            .Take(settings.BatchSize)
            .ToListAsync(cancellationToken);

        foreach (var message in messages)
        {
            await ProcessMessageAsync(context, handlers, message, cancellationToken);
        }
    }

    private async Task ProcessMessageAsync(
        FtelMarketDbContext context,
        Dictionary<string, IOutboxMessageHandler> handlers,
        OutboxMessage message,
        CancellationToken cancellationToken)
    {
        // Le statut « Processing » est enregistre AVANT l'envoi (a mediter pour la Q15).
        message.Status = OutboxMessageStatus.Processing;
        message.AttemptCount++;
        // L'erreur de la tentative precedente ne concerne plus la tentative en cours.
        message.LastError = null;
        await SaveAndNotifyAsync(context, message, cancellationToken);

        // Un echec sur ce message ne doit empecher ni le traitement des suivants, ni le passage suivant.
        try
        {
            if (!handlers.TryGetValue(message.Type, out var handler))
            {
                throw new InvalidOperationException($"Aucun handler n'est enregistré pour le type « {message.Type} ».");
            }

            await handler.HandleAsync(message, cancellationToken);

            message.Status = OutboxMessageStatus.Processed;
            message.ProcessedAt = timeProvider.GetUtcNow().UtcDateTime;
            logger.LogInformation(
                "Message {MessageId} ({MessageType}) traité à la tentative {AttemptCount}.",
                message.Id, message.Type, message.AttemptCount);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            message.Status = OutboxMessageStatus.Failed;
            message.LastError = exception.Message.Length > MaxErrorLength
                ? exception.Message[..MaxErrorLength]
                : exception.Message;
            logger.LogWarning(
                exception,
                "Échec du message {MessageId} ({MessageType}) à la tentative {AttemptCount}.",
                message.Id, message.Type, message.AttemptCount);
        }

        await SaveAndNotifyAsync(context, message, cancellationToken);
    }

    /// <summary>
    /// Enregistre le nouveau statut puis previent le notifier. IOutboxNotifier est une abstraction : son
    /// implementation enregistree dans Program.cs ne fait rien pour l'instant (partie 3).
    /// </summary>
    private async Task SaveAndNotifyAsync(FtelMarketDbContext context, OutboxMessage message, CancellationToken cancellationToken)
    {
        await context.SaveChangesAsync(cancellationToken);
        await notifier.NotifyChangedAsync(message, cancellationToken);
    }
}
