FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY src/TajamarApp.Core/TajamarApp.Core.csproj src/TajamarApp.Core/
COPY src/TajamarApp.Infrastructure/TajamarApp.Infrastructure.csproj src/TajamarApp.Infrastructure/
COPY src/TajamarApp.API/TajamarApp.API.csproj src/TajamarApp.API/
RUN dotnet restore src/TajamarApp.API/TajamarApp.API.csproj

COPY src/ src/
RUN dotnet publish src/TajamarApp.API/TajamarApp.API.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "TajamarApp.API.dll"]
