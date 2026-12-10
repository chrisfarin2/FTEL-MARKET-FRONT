// "using MailKit;" est indispensable depuis MailKit 5 : la surcharge SendAsync(MimeMessage) y est devenue une
// methode d'extension.
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

namespace FTELMarket.Emails;

/// <summary>
/// Envoi de mail en SMTP avec MailKit, la bibliotheque recommandee par Microsoft
/// (System.Net.Mail.SmtpClient est deconseille).
/// </summary>
public class SmtpEmailSender(IOptions<SmtpSettings> options, ILogger<SmtpEmailSender> logger) : IEmailSender
{
    private readonly SmtpSettings settings = options.Value;

    public async Task SendAsync(EmailMessage email, CancellationToken cancellationToken)
    {
        var message = new MimeMessage
        {
            Subject = email.Subject,
            Body = new BodyBuilder { HtmlBody = email.HtmlBody }.ToMessageBody()
        };
        message.From.Add(new MailboxAddress(settings.SenderName, settings.SenderAddress));
        message.To.Add(new MailboxAddress(email.RecipientName, email.RecipientAddress));

        if (email.MessageId is not null)
        {
            message.MessageId = email.MessageId;
        }

        // Une connexion par envoi : simple et suffisant pour le TP. Pour de gros volumes, on reutiliserait la
        // connexion pour plusieurs mails.
        using var client = new SmtpClient();
        await client.ConnectAsync(settings.Host, settings.Port, SecureSocketOptions.None /* Mailpit n'utilise pas TLS. En production : StartTls ou SslOnConnect. */, cancellationToken);
        await client.SendAsync(message, cancellationToken);

        // Pour le TP : simule un serveur lent a confirmer l'envoi. Le delai est volontairement place APRES l'envoi :
        // le mail est deja parti, mais l'appelant attend encore la fin de l'echange avec le serveur.
        await Task.Delay(settings.SimulatedDelay, cancellationToken);

        await client.DisconnectAsync(true, cancellationToken);

        logger.LogInformation("Mail « {Subject} » envoyé à {Recipient}.", email.Subject, email.RecipientAddress);
    }
}
