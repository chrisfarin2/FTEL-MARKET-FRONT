namespace FTELMarket.Emails;

/// <summary>
/// Contrat d'envoi de mail. Les classes qui envoient des mails dependent de cette interface, pas de MailKit.
/// </summary>
public interface IEmailSender
{
    Task SendAsync(EmailMessage email, CancellationToken cancellationToken);
}
