# Events — how to add a new event

Upload the event poster into this folder (`assets/events/`). The home page's "Upcoming event"
card and the Events page (`events.html`) both read this folder on their own.

## 1. Name the poster file

    YYYY-MM-DD_short-name.jpg

The date is the day of the event. Examples:

    2027-01-15_mahamagham-opening.jpg
    2027-02-09_nila-aarathi.png

- Allowed types: .jpg, .jpeg, .png, .webp
- Use English letters, numbers and dashes in the short name (no spaces).
- The short name becomes the title if no details file is added
  (`nila-aarathi` → "Nila Aarathi").

While the date is today or later (India time), the event shows as **Upcoming**.
After that day it moves to **Past events** by itself.

## 2. (Optional) Add a details file

Upload a `.json` file with the **same name** as the poster, for example
`2027-02-09_nila-aarathi.json`. Every field is optional:

```json
{
  "title": "നിളാ ആരതി",
  "subtitle": "Nila Aarathi",
  "time": "വൈകുന്നേരം 6 മുതൽ",
  "place": "തിരുന്നാവായ നിളാതീരം",
  "description": "Short description shown next to the poster.",
  "map": "https://www.google.com/maps/search/?api=1&query=Thirunavaya",
  "end": "2027-02-11"
}
```

`end` is for events that run over several days. The event stays Upcoming until that date.

## 3. Remove an event

Delete the poster (and its .json file) from this folder.

## Uploading from GitHub in the browser

Open github.com/xansar1/mahamagam, go to the `assets/events` folder, click
**Add file → Upload files**, drop the poster in, and click **Commit changes**.
Vercel redeploys the site, and the event shows up in a minute or two.
