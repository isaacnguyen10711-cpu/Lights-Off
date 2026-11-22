using Lights_Off.Data;
using Lights_Off.Models;
using OpenAI;
using OpenAI.Embeddings;
using Microsoft.EntityFrameworkCore;

namespace Lights_Off.Services.OpenAIEmbeddingService
{
    public class Knowledge : IKnowledge
    {
        private readonly EmbeddingClient _client;
        private readonly LightsOffDbContext _context;
        public Knowledge(EmbeddingClient client, LightsOffDbContext context)
        {
            _client = client;
            _context = context;
        }
        public async Task<List<float>> GetEmbeddingAsync(string text)
        {
            OpenAIEmbedding embedding = await _client.GenerateEmbeddingAsync(text);

            // Convert the embedding to a list of floats to match the KnowledgeChunk model's Embeddings property
            return embedding.ToFloats().ToArray().ToList();
        }

        public async Task<List<KnowledgeChunk>> SearchKnowledgeAsync(string query, int topK = 5)
        {
            // Get the embedding for the query
            List<float> queryEmbedding = await GetEmbeddingAsync(query);

            // Retrieve all knowledge chunks from the database
            List<KnowledgeChunk> allKnowledgeChunks = await _context.KnowledgeChunks.ToListAsync();

            // Calculate the cosine similarity between the query embedding and each knowledge chunk and return the top chunks based on similarity
            List<KnowledgeChunk> similarities = allKnowledgeChunks
                .Select(kc => new
                {
                    KnowledgeChunk = kc,
                    Similarity = CosineSimilarity(queryEmbedding, kc.Embeddings)
                })
                .OrderByDescending(x => x.Similarity)
                .Take(topK)
                .Select(x => x.KnowledgeChunk)
                .ToList();

            // Return the top K most similar knowledge chunks
            return similarities;
        }

        private static float CosineSimilarity(List<float> a, List<float> b)
        {
            if (a.Count != b.Count)
            {
                throw new ArgumentException("Vectors must be of the same length for cosine similarity calculation.");
            }
           ;
            double dot = 0, na = 0, nb = 0;
            for (int i = 0; i < a.Count; i++)
            {
                dot += a[i] * b[i];
                na += a[i] * a[i];
                nb += b[i] * b[i];
            }
            var denom = Math.Sqrt(na) * Math.Sqrt(nb);
            return denom == 0 ? 0 : (float)(dot / denom);
        }
    }
}
