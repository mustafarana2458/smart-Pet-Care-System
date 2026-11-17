# AI Breed Detection: Model Card

This file documents the models, datasets, decision rules and known limitations of the
breed-detection module, for use in the FYP report. **No custom training was done**:
two publicly available pre-trained models are combined in a two-stage pipeline.

## 1. Models

| Stage | Purpose | Model (Hugging Face id) | Architecture | Training data | Licence | Size |
|---|---|---|---|---|---|---|
| 1 | Cat / dog / "not a pet" decision **and dog breed** | `facebook/convnext-tiny-224` | ConvNeXt-Tiny (28.6 M parameters), 224×224 input | **ImageNet-1k (ILSVRC-2012)**: 1.28 M images, 1,000 classes, including **118 dog breeds** (the breeds of the Stanford Dogs dataset) and 5 domestic-cat classes | Apache-2.0 | ≈ 110 MB |
| 2 | **Cat breed** | `deyakovleva/vit-base-oxford-iiit-pets` | ViT-B/16 (85.8 M parameters), pre-trained by Google (`google/vit-base-patch16-224`, ImageNet-21k → ImageNet-1k) and fine-tuned by a community author | **Oxford-IIIT Pet Dataset**: 37 breeds (12 cat, 25 dog), ≈ 200 images per breed, 7,349 images | Apache-2.0 | ≈ 343 MB |

Accuracy reported by the model authors (not verified by us):
- ConvNeXt-Tiny: 82.1 % top-1 on the ImageNet-1k validation set (Liu et al., 2022).
- Oxford-pets ViT: 93.5 % accuracy on its own evaluation split, as stated on its model card.

Our own accuracy measurement is produced by the evaluation script in Phase 7 (see §5).

### References
- Z. Liu, H. Mao, C.-Y. Wu, C. Feichtenhofer, T. Darrell, S. Xie, "A ConvNet for the 2020s", CVPR 2022.
- A. Dosovitskiy et al., "An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale", ICLR 2021.
- O. Russakovsky et al., "ImageNet Large Scale Visual Recognition Challenge", IJCV 115(3), 2015.
- O. M. Parkhi, A. Vedaldi, A. Zisserman, C. V. Jawahar, "Cats and Dogs", CVPR 2012 (Oxford-IIIT Pet Dataset).
- A. Khosla, N. Jayadevaprakash, B. Yao, L. Fei-Fei, "Novel Dataset for Fine-Grained Image Categorization" (Stanford Dogs), CVPR Workshop on FGVC, 2011.

## 2. Pipeline

```
photo ──► EXIF rotation, RGB ──► ConvNeXt-Tiny (ImageNet-1k, 1000 classes)
                                   │
              dog score = 118 dog breeds + wild-dog look-alikes (wolf, coyote, dingo, dhole)
              cat score = 5 domestic-cat classes (tabby, tiger cat, Persian, Siamese, Egyptian cat)
                                   │
             dog + cat < 0.25 ? ──► REJECT "not a cat or dog"
                                   │
                 dog ≥ cat ? ──► DOG: top-3 of the 118 breed classes
                                   │      (confidence = breed prob. ÷ dog score)
                                   └─► CAT: Oxford-pets ViT, top-3 of its 12 cat breeds only
```

**"Possibly a mixed or local breed" warning** (`lowConfidence = true`) is shown when any of these hold:
- the top breed's confidence is below **40 %**;
- dog: less than half of the dog score comes from real breeds (the photo mostly looks like a
  dingo/wolf-type dog, typical of South-Asian "desi" street dogs);
- cat: at least **70 %** of the cat score comes from coat-pattern classes (tabby, tiger cat,
  Egyptian cat), typical of ordinary domestic cats. The Oxford model always picks one of its
  12 breeds, even for a mixed-breed cat, so this check prevents over-confident claims.

## 3. Threshold tuning (2026-11-17)

Thresholds were chosen on a small set of real photos (not used for any training):
49 cat/dog photos (Stanford Dogs images via dog.ceo, TheCatAPI, cataas.com, including desi
and mixed-breed dogs) and 46 non-pet photos (random scenes and objects from picsum.photos).

| Pet threshold | Pets accepted | Non-pets wrongly accepted |
|---|---|---|
| 0.15 | 45 / 49 | 0 / 46 |
| **0.25 (chosen)** | **45 / 49** | **0 / 46** |
| 0.30 | 44 / 49 | 0 / 46 |
| 0.50 (initial plan) | 40 / 49 | 0 / 46 |

The highest non-pet score was 0.10, so 0.25 leaves a safe margin. The 4 rejected pet photos
were cats mostly hidden behind or dominated by an object (ball, chair, cheese, keyboard).

Measured speed on the development laptop (CPU only, 4 threads): **≈ 45 ms per dog photo,
≈ 170 ms per cat photo** (cats run both models), plus ≈ 1–12 s one-time model loading.

## 4. Known limitations

- **Breed coverage**: 118 dog breeds and 12 cat breeds. Breeds outside these lists, and
  mixed/local breeds, are mapped to the closest known breed and flagged with the warning.
- **Unusual photos**: pets photographed upside down, partly hidden, or dominated by other
  objects can be rejected or assigned the wrong species. Users are asked for a clear photo
  of one pet.
- **One pet per photo**: the pipeline classifies the whole image; with several animals the
  most prominent one wins.
- **Wild animals** that resemble dogs (wolves, dingoes) are accepted as "dog" on purpose,
  so that local street dogs are not rejected.
- The cat-breed model is a community fine-tune; its reported accuracy comes from its author.

## 5. Evaluation note for the report

The Oxford-pets model may have been trained on all images of the Oxford-IIIT Pet dataset,
and ConvNeXt on ImageNet, which contains the Stanford Dogs images. Measuring accuracy on
those same images would therefore overstate performance. The Phase 7 evaluation script
should use photos that were **not** part of either training set (e.g. the team's own photos).
