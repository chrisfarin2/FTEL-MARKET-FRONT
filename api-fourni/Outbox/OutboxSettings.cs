using System.ComponentModel.DataAnnotations;

namespace FTELMarket.Outbox;

/// <summary>
/// Parametrage du traitement de l'outbox (section "Outbox" de appsettings.json). Les valeurs par defaut
/// s'appliquent si la section est absente.
/// </summary>
public class OutboxSettings
{
    public const string SectionName = "Outbox";

    // Intervalle entre deux lectures de la table d'outbox.
    public TimeSpan PollingInterval { get; set; } = TimeSpan.FromSeconds(5);

    // Nombre maximal de messages traites par passage.
    [Range(1, 1000)]
    public int BatchSize { get; set; } = 20;
}
