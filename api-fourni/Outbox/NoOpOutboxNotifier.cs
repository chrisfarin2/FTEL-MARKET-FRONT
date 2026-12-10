namespace FTELMarket.Outbox;

/// <summary>
/// Implementation qui ne fait rien (pattern Null Object) : le processor fonctionne avant la partie 3, sans
/// avoir a tester si un notifier existe.
/// </summary>
public class NoOpOutboxNotifier : IOutboxNotifier
{
    public Task NotifyChangedAsync(OutboxMessage message, CancellationToken cancellationToken) => Task.CompletedTask;
}
