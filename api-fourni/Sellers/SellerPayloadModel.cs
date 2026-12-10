using System.ComponentModel.DataAnnotations;

namespace FTELMarket.Sellers;

/// <summary>
/// Corps des requetes POST et PUT /sellers. Modele dedie plutot que l'entite : le client ne peut modifier que
/// le nom et le pays (l'email se renseigne en base, voir partie 0.3 de l'enonce).
/// </summary>
public class SellerPayloadModel
{
    [Required(ErrorMessage = "Le nom est obligatoire.")]
    [StringLength(200, ErrorMessage = "Le nom ne peut pas dépasser 200 caractères.")]
    public string Name { get; init; } = string.Empty;

    [Required(ErrorMessage = "Le pays est obligatoire.")]
    [StringLength(100, ErrorMessage = "Le pays ne peut pas dépasser 100 caractères.")]
    public string Country { get; init; } = string.Empty;
}
