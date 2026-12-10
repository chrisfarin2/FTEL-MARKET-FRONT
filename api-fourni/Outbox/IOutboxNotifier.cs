namespace FTELMarket.Outbox;

/// <summary>
/// Point d'extension appele par le processor a chaque changement de statut d'un message.
/// Le processor ne connait que cette interface, pas l'implementation qui se trouve derriere.
/// </summary>
public interface IOutboxNotifier
{
    Task NotifyChangedAsync(OutboxMessage message, CancellationToken cancellationToken);
}
