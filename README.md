# Vindex Wear — Nairobi, Kenya

Hero lookbook, runway, "five ways to wear it", a working bag and a footer.

## Put it online (no coding needed)

From the folder, in Command Prompt:

    git add .
    git commit -m "What you changed"
    git push

Netlify rebuilds by itself after every push.

## The one thing to set: your WhatsApp number

Open `src/data/looks.ts`, find `whatsapp: ""` and put your number between the
quotes in international format, no plus and no spaces. Example:

    whatsapp: "254712345678",

Customers press "Order on WhatsApp" in the bag and their order arrives as a
message to that number.

## Changing things

- Names, prices, descriptions, colours, sizes: `src/data/looks.ts`
- Pictures: the `img` line in `src/data/looks.ts` (currently the Solène demo pictures on smartduke.studio)
- The shop name and city: `BRAND` and `SITE` at the top of `src/data/looks.ts`
