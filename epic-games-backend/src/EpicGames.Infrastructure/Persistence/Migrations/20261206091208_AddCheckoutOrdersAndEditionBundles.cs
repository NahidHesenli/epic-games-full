using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace EpicGames.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCheckoutOrdersAndEditionBundles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "OrderId",
                table: "UserEntitlements",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SourceOrderItemId",
                table: "UserEntitlements",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "EditionIncludedDlcs",
                columns: table => new
                {
                    EditionOfferId = table.Column<int>(type: "integer", nullable: false),
                    DlcOfferId = table.Column<int>(type: "integer", nullable: false),
                    GameId = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EditionIncludedDlcs", x => new { x.EditionOfferId, x.DlcOfferId });
                    table.CheckConstraint("CK_EditionIncludedDlcs_DifferentOffers", "\"EditionOfferId\" <> \"DlcOfferId\"");
                    table.ForeignKey(
                        name: "FK_EditionIncludedDlcs_GameOffers_DlcOfferId_GameId",
                        columns: x => new { x.DlcOfferId, x.GameId },
                        principalTable: "GameOffers",
                        principalColumns: new[] { "Id", "GameId" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EditionIncludedDlcs_GameOffers_EditionOfferId_GameId",
                        columns: x => new { x.EditionOfferId, x.GameId },
                        principalTable: "GameOffers",
                        principalColumns: new[] { "Id", "GameId" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Orders",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    OrderNumber = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    Status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    Currency = table.Column<string>(type: "character(3)", fixedLength: true, maxLength: 3, nullable: false),
                    Subtotal = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    DiscountAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    Total = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    IdempotencyKey = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: false),
                    RequestHash = table.Column<string>(type: "character(64)", fixedLength: true, maxLength: 64, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    CompletedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Orders", x => x.Id);
                    table.CheckConstraint("CK_Orders_Amounts", "\"Subtotal\" >= 0 AND \"DiscountAmount\" >= 0 AND \"Total\" >= 0 AND \"Subtotal\" - \"DiscountAmount\" = \"Total\"");
                    table.ForeignKey(
                        name: "FK_Orders_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OrderItems",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    OrderId = table.Column<Guid>(type: "uuid", nullable: false),
                    ProductType = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    GameId = table.Column<int>(type: "integer", nullable: false),
                    GameOfferId = table.Column<int>(type: "integer", nullable: true),
                    ProductName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ProductSlug = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    BasePrice = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    DiscountPercent = table.Column<int>(type: "integer", nullable: false),
                    DiscountAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    FinalPrice = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: false),
                    Currency = table.Column<string>(type: "character(3)", fixedLength: true, maxLength: 3, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderItems", x => x.Id);
                    table.CheckConstraint("CK_OrderItems_Amounts", "\"BasePrice\" >= 0 AND \"DiscountPercent\" BETWEEN 0 AND 100 AND \"DiscountAmount\" >= 0 AND \"FinalPrice\" >= 0 AND \"BasePrice\" - \"DiscountAmount\" = \"FinalPrice\"");
                    table.CheckConstraint("CK_OrderItems_ProductShape", "(\"ProductType\" = 'BaseGame' AND \"GameOfferId\" IS NULL) OR (\"ProductType\" IN ('Edition', 'DLC') AND \"GameOfferId\" IS NOT NULL)");
                    table.ForeignKey(
                        name: "FK_OrderItems_GameOffers_GameOfferId_GameId",
                        columns: x => new { x.GameOfferId, x.GameId },
                        principalTable: "GameOffers",
                        principalColumns: new[] { "Id", "GameId" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrderItems_Games_GameId",
                        column: x => x.GameId,
                        principalTable: "Games",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrderItems_Orders_OrderId",
                        column: x => x.OrderId,
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_UserEntitlements_OrderId",
                table: "UserEntitlements",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_UserEntitlements_SourceOrderItemId",
                table: "UserEntitlements",
                column: "SourceOrderItemId");

            migrationBuilder.CreateIndex(
                name: "IX_EditionIncludedDlcs_DlcOfferId_GameId",
                table: "EditionIncludedDlcs",
                columns: new[] { "DlcOfferId", "GameId" });

            migrationBuilder.CreateIndex(
                name: "IX_EditionIncludedDlcs_EditionOfferId_GameId",
                table: "EditionIncludedDlcs",
                columns: new[] { "EditionOfferId", "GameId" });

            migrationBuilder.CreateIndex(
                name: "IX_OrderItems_GameId",
                table: "OrderItems",
                column: "GameId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderItems_GameOfferId_GameId",
                table: "OrderItems",
                columns: new[] { "GameOfferId", "GameId" });

            migrationBuilder.CreateIndex(
                name: "IX_OrderItems_OrderId",
                table: "OrderItems",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_OrderNumber",
                table: "Orders",
                column: "OrderNumber",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Orders_UserId_CreatedAt",
                table: "Orders",
                columns: new[] { "UserId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Orders_UserId_IdempotencyKey",
                table: "Orders",
                columns: new[] { "UserId", "IdempotencyKey" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_UserEntitlements_OrderItems_SourceOrderItemId",
                table: "UserEntitlements",
                column: "SourceOrderItemId",
                principalTable: "OrderItems",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_UserEntitlements_Orders_OrderId",
                table: "UserEntitlements",
                column: "OrderId",
                principalTable: "Orders",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_UserEntitlements_OrderItems_SourceOrderItemId",
                table: "UserEntitlements");

            migrationBuilder.DropForeignKey(
                name: "FK_UserEntitlements_Orders_OrderId",
                table: "UserEntitlements");

            migrationBuilder.DropTable(
                name: "EditionIncludedDlcs");

            migrationBuilder.DropTable(
                name: "OrderItems");

            migrationBuilder.DropTable(
                name: "Orders");

            migrationBuilder.DropIndex(
                name: "IX_UserEntitlements_OrderId",
                table: "UserEntitlements");

            migrationBuilder.DropIndex(
                name: "IX_UserEntitlements_SourceOrderItemId",
                table: "UserEntitlements");

            migrationBuilder.DropColumn(
                name: "OrderId",
                table: "UserEntitlements");

            migrationBuilder.DropColumn(
                name: "SourceOrderItemId",
                table: "UserEntitlements");
        }
    }
}
