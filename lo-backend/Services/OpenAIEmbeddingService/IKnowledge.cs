namespace Lights_Off.Services.OpenAIEmbeddingService
{
    public interface IKnowledge 
    {
        Task<List<float>> GetEmbeddingAsync(string text);
        Task SearchKnowledgeAsync(string query, int topK = 5);
    }
}
