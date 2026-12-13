using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EpicGames.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddGameArchiveStatus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "ArchivedAt",
                table: "Games",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsArchived",
                table: "Games",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateIndex(
                name: "IX_Games_IsArchived",
                table: "Games",
                column: "IsArchived");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Games_ArchiveStatus",
                table: "Games",
                sql: "NOT (\"IsArchived\" AND \"IsPublished\")");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Games_IsArchived",
                table: "Games");

            migrationBuilder.DropCheckConstraint(
                name: "CK_Games_ArchiveStatus",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "ArchivedAt",
                table: "Games");

            migrationBuilder.DropColumn(
                name: "IsArchived",
                table: "Games");
        }
    }
}
