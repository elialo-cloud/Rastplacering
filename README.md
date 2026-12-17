# Rastplacering

En mobilanpassad webbapp för att planera och visa personalens placering på skolgården.

## Funktioner i första prototypen

- Ladda upp ett foto eller en flygbild av skolgården som kartbakgrund.
- Skapa och namnge ansvarsområden direkt på kartan.
- Dra personal från personallistan till ett område, eller välj ett område och klicka på personal.
- Ställ in rekommenderad bemanning per område.
- Byt mellan förmiddagsrast, lunchrast och eftermiddagsrast.
- Spara den aktuella vyn lokalt i webbläsaren.
- Mobilanpassat gränssnitt.

## Kom igång

Kräver Node.js 20 eller senare.

```bash
npm install
npm run dev
```

Öppna adressen som Vite skriver ut i terminalen.

## Realtid med Supabase

Skapa ett Supabase-projekt och lägg in projektets URL och anon/publishable key i en lokal `.env`-fil:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

När dessa värden finns aktiveras en Supabase Realtime Broadcast-kanal så att öppna klienter kan se varandras ändringar. Utan Supabase kör appen i lokalt demoläge.

> Nuvarande prototyp sparar lokalt i webbläsaren. Broadcast synkar ändringar mellan öppna sessioner men är inte en beständig databas. Nästa steg är att lägga till Supabase-tabeller och Storage för att spara personal, kartbilder och placeringar mellan besök.

## Bygg

```bash
npm run build
```

## Teknik

- React + TypeScript
- Vite
- Supabase Realtime
- Lucide icons
