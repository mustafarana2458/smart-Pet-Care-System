"""
Label handling for the two models.

ImageNet-1k (gate + dog breeds):
  * indices 151-268 are the 118 dog breeds (these are the Stanford Dogs breeds)
  * indices 281-285 are domestic cats (tabby, tiger cat, Persian, Siamese, Egyptian cat)
  Everything else (wolves, foxes, big cats, objects, people, ...) counts as "not a pet".

Oxford-IIIT Pet model (cat breeds): 37 labels, 12 of which are cat breeds.
"""

DOG_INDICES = range(151, 269)   # inclusive 151..268: the 118 dog breeds
CAT_INDICES = range(281, 286)   # inclusive 281..285: domestic cats

# Wild canids that local/street dogs (e.g. the South-Asian "desi" pariah dog) are often
# mistaken for: timber/white/red wolf, coyote, dingo, dhole. They count as "dog" for the
# cat/dog/neither decision, but are not breeds, so a high share lowers breed confidence.
DOG_LOOKALIKE_INDICES = range(269, 275)  # inclusive 269..274

# ImageNet cat classes that describe a coat pattern rather than a breed
# (tabby, tiger cat, Egyptian cat). A high share suggests an ordinary domestic cat.
GENERIC_CAT_INDICES = (281, 282, 285)

# The 12 cat breeds of the Oxford-IIIT Pet dataset (label names as used by the model)
OXFORD_CAT_BREEDS = {
    "Abyssinian", "Bengal", "Birman", "Bombay", "British Shorthair", "Egyptian Mau",
    "Maine Coon", "Persian", "Ragdoll", "Russian Blue", "Siamese", "Sphynx",
}

# ImageNet names that read badly once shortened, mapped to common English breed names.
# NOTE: the Node server keeps the previous display names as aliases (LEGACY_AI_NAMES in
# backend/src/seed/data/breeds/legacyNames.js), so older detection history still matches.
_DOG_NAME_OVERRIDES = {
    "Japanese spaniel": "Japanese Chin",
    "Maltese dog": "Maltese",
    "Pekinese": "Pekingese",
    "Shih-Tzu": "Shih Tzu",
    "Blenheim spaniel": "Cavalier King Charles Spaniel",
    "basset": "Basset Hound",
    "bluetick": "Bluetick Coonhound",
    "black-and-tan coonhound": "Black and Tan Coonhound",
    "Walker hound": "Treeing Walker Coonhound",
    "redbone": "Redbone Coonhound",
    "Staffordshire bullterrier": "Staffordshire Bull Terrier",
    "wire-haired fox terrier": "Wire Fox Terrier",
    "Airedale": "Airedale Terrier",
    "cairn": "Cairn Terrier",
    "Dandie Dinmont": "Dandie Dinmont Terrier",
    "Boston bull": "Boston Terrier",
    "Scotch terrier": "Scottish Terrier",
    "soft-coated wheaten terrier": "Soft Coated Wheaten Terrier",
    "Lhasa": "Lhasa Apso",
    "flat-coated retriever": "Flat-Coated Retriever",
    "curly-coated retriever": "Curly-Coated Retriever",
    "German short-haired pointer": "German Shorthaired Pointer",
    "Brittany spaniel": "Brittany",
    "clumber": "Clumber Spaniel",
    "English springer": "English Springer Spaniel",
    "groenendael": "Belgian Groenendael",
    "malinois": "Belgian Malinois",
    "kelpie": "Australian Kelpie",
    "collie": "Rough Collie",
    "German shepherd": "German Shepherd",
    "Greater Swiss Mountain dog": "Greater Swiss Mountain Dog",
    "Appenzeller": "Appenzeller Sennenhund",
    "EntleBucher": "Entlebucher Mountain Dog",
    "bull mastiff": "Bullmastiff",
    "Eskimo dog": "Husky (Eskimo Dog)",
    "malamute": "Alaskan Malamute",
    "Leonberg": "Leonberger",
    "chow": "Chow Chow",
    "Brabancon griffon": "Brabançon Griffon",
    "Pembroke": "Pembroke Welsh Corgi",
    "Cardigan": "Cardigan Welsh Corgi",
    "Bouvier des Flandres": "Bouvier des Flandres",
    "Mexican hairless": "Mexican Hairless (Xoloitzcuintli)",
    "dingo": "Dingo",
    "dhole": "Dhole",
}


def _title(words: str) -> str:
    """Capitalise each word but keep existing capitals (e.g. 'Labrador retriever' -> 'Labrador Retriever')."""
    return " ".join(w[:1].upper() + w[1:] for w in words.split())


def clean_dog_name(imagenet_label: str) -> str:
    """'German shepherd, German shepherd dog, alsatian' -> 'German Shepherd'."""
    first = imagenet_label.split(",")[0].strip()
    return _DOG_NAME_OVERRIDES.get(first, _title(first))


def clean_cat_name(oxford_label: str) -> str:
    return _title(oxford_label)
