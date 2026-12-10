using System.Linq.Expressions;
using FTELMarket.Data;
using FTELMarket.Data.Entities;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FTELMarket.Sellers;

/// <summary>
/// Gestion des vendeurs pour la page Vendeurs du front : liste, ajout et modification (pas de suppression).
/// Fourni tel quel : il alimente la page Vendeurs du front et ne fait pas l'objet du TP. Adaptez les namespaces
/// (using) a ceux de votre projet.
/// </summary>
[ApiController]
[Route("api/sellers")]
public class SellersController(FtelMarketDbContext context) : ControllerBase
{
    private const string GetSellerRouteName = "GetSeller";

    // Projection reutilisee par toutes les lectures : seules les colonnes utiles sont lues.
    private static readonly Expression<Func<Seller, SellerModel>> Projection = seller => new SellerModel
    {
        Id = seller.Id,
        Name = seller.CompanyName,
        Country = seller.Country
    };

    [HttpGet]
    public async Task<ActionResult<List<SellerModel>>> GetSellersAsync(CancellationToken cancellationToken) =>
        await context.Sellers
            .AsNoTracking()
            .OrderBy(seller => seller.CompanyName)
            .Select(Projection)
            .ToListAsync(cancellationToken);

    [HttpGet("{id:int}", Name = GetSellerRouteName)]
    public async Task<ActionResult<SellerModel>> GetSellerAsync(int id, CancellationToken cancellationToken)
    {
        var seller = await FindSellerModelAsync(id, cancellationToken);

        return seller is null ? SellerNotFound(id) : seller;
    }

    [HttpPost]
    public async Task<ActionResult<SellerModel>> CreateSellerAsync(SellerPayloadModel payload, CancellationToken cancellationToken)
    {
        // L'email n'est pas saisi ici : un vendeur cree depuis le front n'a pas d'adresse tant qu'elle n'est pas
        // renseignee en base (partie 0.3).
        var seller = new Seller
        {
            CompanyName = payload.Name,
            Country = payload.Country
        };

        context.Sellers.Add(seller);
        await context.SaveChangesAsync(cancellationToken);

        return CreatedAtRoute(GetSellerRouteName, new { id = seller.Id }, await FindSellerModelAsync(seller.Id, cancellationToken));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<SellerModel>> UpdateSellerAsync(int id, SellerPayloadModel payload, CancellationToken cancellationToken)
    {
        var seller = await context.Sellers.FirstOrDefaultAsync(seller => seller.Id == id, cancellationToken);

        if (seller is null)
        {
            return SellerNotFound(id);
        }

        // Seuls le nom et le pays sont modifiables : l'email existant est conserve.
        seller.CompanyName = payload.Name;
        seller.Country = payload.Country;
        await context.SaveChangesAsync(cancellationToken);

        var updatedSeller = await FindSellerModelAsync(id, cancellationToken);

        return updatedSeller is null ? SellerNotFound(id) : updatedSeller;
    }

    private Task<SellerModel?> FindSellerModelAsync(int id, CancellationToken cancellationToken) =>
        context.Sellers
            .AsNoTracking()
            .Where(seller => seller.Id == id)
            .Select(Projection)
            .FirstOrDefaultAsync(cancellationToken);

    // Erreur metier au format { "message": "..." } attendu par le front.
    private NotFoundObjectResult SellerNotFound(int id) => NotFound(new { Message = $"Le vendeur {id} est introuvable." });
}
