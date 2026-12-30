# No-Spend January with Captain No-Fun

A 31-day no-spend tracker for the phone. Each day you log "Nope." or "I bought it" with what tempted you and its price. It adds up the money you kept, shows the month at a glance, gives a Captain's rule for each day, puts a daily reminder in your calendar, and holds a 48-hour wait list.

On an iPhone, add it to the Home Screen (Share, then Add to Home Screen) and open it from that icon.

## Where the data lives

Everything you enter stays in the browser on your phone. There is no server and no account, and the page is set to refuse connections to any other site. Two things leave the app only when you ask: a calendar link opens Google Calendar with the reminder filled in, and Save backup hands a file to your phone.

## Build

    sh build.sh

The app is written to `site/`.

## Check

`node flows.mjs <url> chromium` (or `webkit`) replays the app at phone size in Playwright.

This code has no open-source license. The Captain's rules and the Captain No-Fun name and picture belong to their owner.
