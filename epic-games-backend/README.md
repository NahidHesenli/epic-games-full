# Epic Games Store Clone — ASP.NET Core API

.NET 8 Web API, PostgreSQL, Entity Framework Core və ASP.NET Core Identity. Frontend ayrıca yerləşdirilir.

## Lokal qurulum

PostgreSQL-də ayrıca baza yarat. Həmin bazanın connection string-ini və 32 və ya daha çox baytlıq təsadüfi JWT açarının Base64 dəyərini yerləşdir. Testlər yazma və silmə əməliyyatları etdiyi üçün canlı bazanı istifadə etmə.

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<LOCAL_POSTGRES_CONNECTION>" --project src/EpicGames.API
dotnet user-secrets set "Jwt:Key" "<BASE64_KEY>" --project src/EpicGames.API
dotnet tool restore --tool-manifest dotnet-tools.json
dotnet ef database update --project src/EpicGames.Infrastructure --startup-project src/EpicGames.API
dotnet run --project src/EpicGames.API --launch-profile http -- --seed-roles=true
dotnet run --project src/EpicGames.API --launch-profile http -- --seed-catalog=true --seed-demo-content=true
dotnet run --project src/EpicGames.API --launch-profile http -- --seed-store-catalog=true
dotnet run --project src/EpicGames.API --launch-profile http -- --seed-epic-games=true
dotnet run --project src/EpicGames.API --launch-profile http -- --seed-store-catalog=true --catalog-file=browse-expansion.json
dotnet run --project src/EpicGames.API --launch-profile http
```

`--seed-store-catalog=true` əmri `SeedData/store-catalog.json` faylındakı oyunları, mediaya aid keçidləri, paketləri və kampaniyaları əlavə edir. Təkrar icrada mövcud oyunlar və kampaniya tarixləri qorunur. Kataloq videoları Epic Games Store və nəşriyyatçıların açıq media keçidlərindən açılır.

### Lokal achievements

Miqrasiyalardan sonra mövcud kataloqa başlanğıc nailiyyətlərini əlavə etmək üçün `dotnet run --project src/EpicGames.API --launch-profile http -- --seed-achievements=true` əmrini işlət. Demo kataloq seed-i də bu dəstləri yaradır. Oyunu kitabxanaya əlavə et və oyun səhifəsində **Achievements → Start session** seç. Sessiyanı bitirdikdə server oyun vaxtını hesablayır. Admin panelində **Games → oyun → Achievements** bölməsindən hədəfləri və XP-ni idarə etmək olur.

EF komandasını Development mühitində işə sal və ya konfiqurasiyanı environment ilə ver. SDK `global.json` faylında göstərilib. Development API `http://localhost:5214`, Swagger `/swagger`, hazırlıq yoxlaması `/api/health`. Development məktubları `src/EpicGames.API/App_Data/mail` altına yazılır.

Qeydiyyatdan keçdikdən sonra ayrıca komanda ilə həmin hesabı admin et və yenidən daxil ol.

```bash
dotnet run --project src/EpicGames.API --launch-profile http -- --grant-admin=admin@example.com
dotnet test EpicGames.sln -c Release
```

## Host konfiqurasiyası

| Dəyişən | Dəyər |
|---|---|
| `ConnectionStrings__DefaultConnection` | Hostdakı PostgreSQL bağlantısı |
| `Jwt__Key` | Təsadüfi Base64 açar |
| `Email__Host`, `Email__Port`, `Email__Username`, `Email__Password`, `Email__From` | SMTP məlumatları |
| `Storage__DataPath` | Data Protection açarları üçün yazıla bilən qalıcı volume |
| `CLOUDINARY_URL` | Cloudinary hesabının server tərəfdə saxlanan yükləmə konfiqurasiyası. Lokalda `Cloudinary:Url` User Secrets açarı da oxunur. |
| `Storage__LegacyMediaPath` | Köhnə `/uploads/` keçidləri üçün layihədən kənarda yerləşən müvəqqəti, yalnız oxunan qovluq |
| `ASPNETCORE_ENVIRONMENT` | Adi host üçün `Production`, test kartı sifarişləri üçün `Demo` |
| `Cors__AllowedOrigins__0` | API-ni birbaşa çağıran ayrıca frontend varsa onun tam origin-i |
| `Maintenance__EnableCli` | Yalnız idarə olunan bir dəfəlik seed və admin CLI prosesində `true` |

Dockerfile ASP.NET Core hostu üçün 8080 portunu istifadə edir. Xarici HTTPS-i host və ya onun reverse proxy-si təmin edir. Rolu və sample datanı ilk qurulumda bir dəfə seed et. Production və Demo-da mövcud account üçün admin səlahiyyəti yalnız idarə olunan CLI prosesi ilə verilir. Hosted Demo və Production-da email təsdiqi default olaraq tələb edilir. Test sifarişi zamanı kart sahələri brauzerdə qalır və API-yə yalnız test sifarişi göstəricisi göndərilir.

Migration-ları .NET SDK və EF aləti olan inzibati mühitdən canlı hostu açmazdan əvvəl tətbiq et. Data volume, DB və açarları backup-a daxil et. Arxivdə development məktubları və lokal konfiqurasiya sirləri saxlanılmır.
