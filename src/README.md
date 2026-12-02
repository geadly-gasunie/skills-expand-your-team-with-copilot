# Mergington High School Activities

A super simple website application that allows students to view and sign up for extracurricular activities.

## Features

- View all available extracurricular activities
- Sign up for activities
- Filter activities by difficulty, category, day, and time
- Share activities on Facebook, X, or WhatsApp, or copy an activity link

Activities may include a `difficulty` field set to `Beginner`, `Intermediate`,
or `Advanced`. Omit the field for activities suitable for all levels. The
difficulty filter's **All levels** option shows only those activities, while
**Any difficulty** shows activities regardless of difficulty.

Shared links prefill the activity search. Sharing is available without logging in,
including for full activities. Only the activity name, description, schedule, and
link are shared; participant information is not included. If clipboard access is
unavailable or denied, a dialog provides the link for manual copying.

## Development Guide

For detailed setup and development instructions, please refer to our [Development Guide](../docs/how-to-develop.md).

Run the frontend sharing tests with `node --test src/tests/app.test.cjs` from the repository root.
