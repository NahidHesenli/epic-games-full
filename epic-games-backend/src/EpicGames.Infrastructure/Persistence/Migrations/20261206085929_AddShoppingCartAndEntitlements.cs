using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace EpicGames.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddShoppingCartAndEntitlements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddUniqueConstraint(
                name: "AK_GameOffers_Id_GameId",
                table: "GameOffers",
                columns: new[] { "Id", "GameId" });

            migrationBuilder.CreateTable(
                name: "Carts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Carts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Carts_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UserEntitlements",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    GameId = table.Column<int>(type: "integer", nullable: false),
                    GameOfferId = table.Column<int>(type: "integer", nullable: true),
                    Type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    AcquiredAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserEntitlements", x => x.Id);
                    table.CheckConstraint("CK_UserEntitlements_ProductShape", "(\"Type\" = 'BaseGame' AND \"GameOfferId\" IS NULL) OR (\"Type\" IN ('Edition', 'DLC') AND \"GameOfferId\" IS NOT NULL)");
                    table.ForeignKey(
                        name: "FK_UserEntitlements_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_UserEntitlements_GameOffers_GameOfferId_GameId",
                        columns: x => new { x.GameOfferId, x.GameId },
                        principalTable: "GameOffers",
                        principalColumns: new[] { "Id", "GameId" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_UserEntitlements_Games_GameId",
                        column: x => x.GameId,
                        principalTable: "Games",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CartItems",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CartId = table.Column<int>(type: "integer", nullable: false),
                    GameId = table.Column<int>(type: "integer", nullable: false),
                    GameOfferId = table.Column<int>(type: "integer", nullable: true),
                    Type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    GrantsBaseGame = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CartItems", x => x.Id);
                    table.CheckConstraint("CK_CartItems_ProductShape", "(\"Type\" = 'BaseGame' AND \"GameOfferId\" IS NULL AND \"GrantsBaseGame\") OR (\"Type\" = 'Edition' AND \"GameOfferId\" IS NOT NULL AND \"GrantsBaseGame\") OR (\"Type\" = 'DLC' AND \"GameOfferId\" IS NOT NULL AND NOT \"GrantsBaseGame\")");
                    table.ForeignKey(
                        name: "FK_CartItems_Carts_CartId",
                        column: x => x.CartId,
                        principalTable: "Carts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_CartItems_GameOffers_GameOfferId_GameId",
                        columns: x => new { x.GameOfferId, x.GameId },
                        principalTable: "GameOffers",
                        principalColumns: new[] { "Id", "GameId" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CartItems_Games_GameId",
                        column: x => x.GameId,
                        principalTable: "Games",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_CartId",
                table: "CartItems",
                column: "CartId");

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_CartId_GameId",
                table: "CartItems",
                columns: new[] { "CartId", "GameId" },
                unique: true,
                filter: "\"GrantsBaseGame\" = TRUE");

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_CartId_GameOfferId",
                table: "CartItems",
                columns: new[] { "CartId", "GameOfferId" },
                unique: true,
                filter: "\"GameOfferId\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_GameId",
                table: "CartItems",
                column: "GameId");

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_GameOfferId_GameId",
                table: "CartItems",
                columns: new[] { "GameOfferId", "GameId" });

            migrationBuilder.CreateIndex(
                name: "IX_Carts_UserId",
                table: "Carts",
                column: "UserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_UserEntitlements_AcquiredAt",
                table: "UserEntitlements",
                column: "AcquiredAt");

            migrationBuilder.CreateIndex(
                name: "IX_UserEntitlements_GameId",
                table: "UserEntitlements",
                column: "GameId");

            migrationBuilder.CreateIndex(
                name: "IX_UserEntitlements_GameOfferId_GameId",
                table: "UserEntitlements",
                columns: new[] { "GameOfferId", "GameId" });

            migrationBuilder.CreateIndex(
                name: "IX_UserEntitlements_UserId_GameId",
                table: "UserEntitlements",
                columns: new[] { "UserId", "GameId" },
                unique: true,
                filter: "\"Type\" = 'BaseGame'");

            migrationBuilder.CreateIndex(
                name: "IX_UserEntitlements_UserId_GameOfferId",
                table: "UserEntitlements",
                columns: new[] { "UserId", "GameOfferId" },
                unique: true,
                filter: "\"GameOfferId\" IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CartItems");

            migrationBuilder.DropTable(
                name: "UserEntitlements");

            migrationBuilder.DropTable(
                name: "Carts");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_GameOffers_Id_GameId",
                table: "GameOffers");
        }
    }
}
