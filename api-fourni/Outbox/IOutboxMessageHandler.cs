namespace FTELMarket.Outbox;

/// <summary>
/// Traitement d'un type de message de l'outbox. Une implementation par type, enregistree dans l'injection de
/// dependance : le processor n'a jamais besoin d'etre modifie pour un nouveau type de message.
/// Une exception levee par HandleAsync fait passer le message en echec (il sera retente).
/// </summary>
public interface IOutboxMessageHandler
{
    string MessageType { get; }

    Task HandleAsync(OutboxMessage message, CancellationToken cancellationToken);
}
