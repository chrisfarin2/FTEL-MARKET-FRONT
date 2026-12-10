namespace FTELMarket.Outbox;

/// <summary>
/// Une ligne de l'outbox : l'intention d'executer une action (ici envoyer un mail), enregistree dans la meme
/// transaction que la donnee metier, puis executee plus tard par OutboxProcessor.
/// </summary>
public class OutboxMessage
{
    public Guid Id { get; set; }
    // Type de message, utilise pour trouver le handler correspondant (ex : "ProductPublished").
    public string Type { get; set; } = string.Empty;
    // Contenu serialise en JSON. Generique : la table sert a tous les types de messages.
    public string Payload { get; set; } = string.Empty;
    public OutboxMessageStatus Status { get; set; }
    public int AttemptCount { get; set; }
    public string? LastError { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ProcessedAt { get; set; }
}
