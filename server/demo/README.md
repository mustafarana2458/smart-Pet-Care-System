# Demo photos (optional)

`npm run seed:demo` creates the demo account **demo@smartpetcare.test / Demo@1234** with three pets.
Put your own photos here (one clear photo of one animal each) to show pet photos and real
breed detections in the demo:

| File name (exactly) | Photo of | Demo pet |
|---|---|---|
| `labrador.jpg` | a Labrador Retriever | Max |
| `persian.jpg` | a Persian cat | Luna |
| `desi-puppy.jpg` | a local (desi) puppy | Sheru |

- `.jpeg`, `.png` and `.webp` also work (e.g. `persian.png`). Maximum 5 MB each.
- Use photos you own or have permission to use.
- Detections are created only if the AI service is running (`npm run dev` in another terminal).
- Missing photos are fine: the demo seed then creates the pets without photos and skips detections.
- Run `npm run seed:demo` again at any time to reset the demo account (other accounts are never touched).
