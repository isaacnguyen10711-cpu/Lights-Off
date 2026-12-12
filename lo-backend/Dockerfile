# stage 1: build the app with the full .NET SDK
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# restore packages first so docker can cache this step when only code changes
COPY ["Lights Off.csproj", "./"]
RUN dotnet restore "Lights Off.csproj"

# then copy everything else and publish a release build
COPY . .
RUN dotnet publish "Lights Off.csproj" -c Release -o /app/publish --no-restore

# stage 2: only the small runtime image goes to vercel, not the whole SDK
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app/publish .

# vercel sends traffic to port 80 by default
ENV ASPNETCORE_HTTP_PORTS=80
EXPOSE 80

# the dll name has a space in it, this form handles that fine
ENTRYPOINT ["dotnet", "Lights Off.dll"]
