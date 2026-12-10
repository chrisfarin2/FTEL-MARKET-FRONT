namespace FTELMarket.Sellers;

/// <summary>
/// Vendeur tel qu'expose au front (liste deroulante du formulaire produit et page Vendeurs).
/// L'email n'est volontairement pas expose : il ne sert qu'a l'envoi des mails, cote serveur.
/// </summary>
public class SellerModel
{
    public required int Id { get; init; }
    public required string Name { get; init; }
    public required string Country { get; init; }
}
