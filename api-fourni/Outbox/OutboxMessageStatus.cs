namespace FTELMarket.Outbox;

public enum OutboxMessageStatus
{
    // Ecrit par la requete, en attente de traitement.
    Pending,
    // En cours de traitement. Reste ainsi si l'application s'arrete pendant l'envoi.
    Processing,
    Processed,
    // Derniere tentative en echec : le message sera retente au passage suivant.
    Failed
}
