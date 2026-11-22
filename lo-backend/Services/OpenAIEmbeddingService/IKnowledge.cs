using Lights_Off.Models;

namespace Lights_Off.Services.OpenAIEmbeddingService
{
    public interface IKnowledge 
    {
        Task<List<float>> GetEmbeddingAsync(string text);
        Task<List<KnowledgeChunk>> SearchKnowledgeAsync(string query, int topK = 5);
    }
}
