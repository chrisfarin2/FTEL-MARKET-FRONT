namespace FTELMarket.Emails;

/// <summary>
/// Un mail a envoyer. MessageId est facultatif : il servira au bonus B2 (idempotence).
/// </summary>
public record EmailMessage(
    string RecipientAddress,
    string RecipientName,
    string Subject,
    string HtmlBody,
    string? MessageId = null);
