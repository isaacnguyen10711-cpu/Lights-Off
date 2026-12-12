using Microsoft.EntityFrameworkCore;
using Lights_Off.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
namespace Lights_Off.Data
{
    public class LightsOffDbContext : IdentityDbContext<User, IdentityRole<int>, int >, IDataProtectionKeyContext
    {
        public LightsOffDbContext(DbContextOptions<LightsOffDbContext> options) : base(options)
        {
        }
        // the keys that encrypt login cookies (see AddDataProtection in Program.cs)
        public DbSet<DataProtectionKey> DataProtectionKeys { get; set; } = null!;
        public DbSet<SleepLog> SleepLogs { get; set; } = null!;
        public DbSet<MonthlyReview> MonthlyReviews { get; set; } = null!;
        public DbSet<KnowledgeChunk> KnowledgeChunks { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure the SleepLog entity with a unique index on UserId and Date because a user can only have one sleep log per day
            modelBuilder.Entity<SleepLog>()
                .HasIndex(s => new { s.UserId, s.Date })
                .IsUnique(); 

            // one saved review per user per month
            modelBuilder.Entity<MonthlyReview>()
                .HasIndex(r => new { r.UserId, r.Year, r.Month })
                .IsUnique();

            // the frontend sends times with no timezone (like "2026-11-02T22:30"),
            // and postgres only accepts that in a "without time zone" column
            modelBuilder.Entity<SleepLog>()
                .Property(s => s.Bedtime)
                .HasColumnType("timestamp without time zone");
            modelBuilder.Entity<SleepLog>()
                .Property(s => s.WakeUpTime)
                .HasColumnType("timestamp without time zone");
        }

    }

}
