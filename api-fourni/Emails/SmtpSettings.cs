using System.ComponentModel.DataAnnotations;

namespace FTELMarket.Emails;

/// <summary>
/// Parametrage SMTP (section "Smtp" de appsettings). Les annotations sont verifiees au demarrage grace a
/// ValidateDataAnnotations() + ValidateOnStart() dans Program.cs.
/// </summary>
public class SmtpSettings
{
    public const string SectionName = "Smtp";

    [Required(AllowEmptyStrings = false)]
    public string Host { get; set; } = string.Empty;

    [Range(1, 65535)]
    public int Port { get; set; }

    [Required(AllowEmptyStrings = false)]
    [EmailAddress]
    public string SenderAddress { get; set; } = string.Empty;

    [Required(AllowEmptyStrings = false)]
    public string SenderName { get; set; } = string.Empty;

    // Pour le TP uniquement : delai ajoute apres chaque envoi pour simuler un serveur mail lent a repondre
    // (parties 1.3 et 2.6).
    public TimeSpan SimulatedDelay { get; set; } = TimeSpan.Zero;
}
