using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace EpicGames.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddHomepageManagement : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "HeroSlides",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Title = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    ImageUrl = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    ButtonText = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    GameId = table.Column<int>(type: "integer", nullable: true),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    IsPublished = table.Column<bool>(type: "boolean", nullable: false),
                    VisibleFrom = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    VisibleUntil = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HeroSlides", x => x.Id);
                    table.CheckConstraint("CK_HeroSlides_DisplayOrder", "\"DisplayOrder\" >= 0");
                    table.CheckConstraint("CK_HeroSlides_Visibility", "\"VisibleUntil\" IS NULL OR \"VisibleFrom\" IS NULL OR \"VisibleUntil\" > \"VisibleFrom\"");
                    table.ForeignKey(
                        name: "FK_HeroSlides_Games_GameId",
                        column: x => x.GameId,
                        principalTable: "Games",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "HomepageSections",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    Slug = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                    SectionType = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    Source = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    MaxItems = table.Column<int>(type: "integer", nullable: false),
                    IsPublished = table.Column<bool>(type: "boolean", nullable: false),
                    VisibleFrom = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    VisibleUntil = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomepageSections", x => x.Id);
                    table.CheckConstraint("CK_HomepageSections_DisplayOrder", "\"DisplayOrder\" >= 0");
                    table.CheckConstraint("CK_HomepageSections_MaxItems", "\"MaxItems\" BETWEEN 1 AND 50");
                    table.CheckConstraint("CK_HomepageSections_Visibility", "\"VisibleUntil\" IS NULL OR \"VisibleFrom\" IS NULL OR \"VisibleUntil\" > \"VisibleFrom\"");
                });

            migrationBuilder.CreateTable(
                name: "HomepageSectionItems",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    HomepageSectionId = table.Column<int>(type: "integer", nullable: false),
                    GameId = table.Column<int>(type: "integer", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomepageSectionItems", x => x.Id);
                    table.CheckConstraint("CK_HomepageSectionItems_DisplayOrder", "\"DisplayOrder\" >= 0");
                    table.ForeignKey(
                        name: "FK_HomepageSectionItems_Games_GameId",
                        column: x => x.GameId,
                        principalTable: "Games",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_HomepageSectionItems_HomepageSections_HomepageSectionId",
                        column: x => x.HomepageSectionId,
                        principalTable: "HomepageSections",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_HeroSlides_DisplayOrder",
                table: "HeroSlides",
                column: "DisplayOrder",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HeroSlides_GameId",
                table: "HeroSlides",
                column: "GameId");

            migrationBuilder.CreateIndex(
                name: "IX_HeroSlides_IsPublished_VisibleFrom_VisibleUntil",
                table: "HeroSlides",
                columns: new[] { "IsPublished", "VisibleFrom", "VisibleUntil" });

            migrationBuilder.CreateIndex(
                name: "IX_HomepageSectionItems_GameId",
                table: "HomepageSectionItems",
                column: "GameId");

            migrationBuilder.CreateIndex(
                name: "IX_HomepageSectionItems_HomepageSectionId_DisplayOrder",
                table: "HomepageSectionItems",
                columns: new[] { "HomepageSectionId", "DisplayOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomepageSectionItems_HomepageSectionId_GameId",
                table: "HomepageSectionItems",
                columns: new[] { "HomepageSectionId", "GameId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomepageSections_DisplayOrder",
                table: "HomepageSections",
                column: "DisplayOrder",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomepageSections_IsPublished_VisibleFrom_VisibleUntil",
                table: "HomepageSections",
                columns: new[] { "IsPublished", "VisibleFrom", "VisibleUntil" });

            migrationBuilder.CreateIndex(
                name: "IX_HomepageSections_Slug",
                table: "HomepageSections",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "HeroSlides");

            migrationBuilder.DropTable(
                name: "HomepageSectionItems");

            migrationBuilder.DropTable(
                name: "HomepageSections");
        }
    }
}
