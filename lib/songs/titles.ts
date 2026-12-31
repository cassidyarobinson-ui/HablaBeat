/** What each song's title means in English. */
export const TITLE_IN_ENGLISH: Record<number, string> = {
  1: "The Alphabet", 2: "Special Characters", 3: "The Vowels, Sing Now", 4: "Parts of the Body and Face", 5: "Pretty Clothes",
  6: "My Family", 7: "The Jobs", 8: "Alphabet Animals", 9: "My Pets", 10: "Animal Habitats",
  11: "In My House", 12: "Where Is It?", 13: "The Directions", 14: "One to Twenty", 15: "Ten to One Hundred",
  16: "Days, Months and Seasons", 17: "What Time Is It?", 18: "The Colors", 19: "I'm Happy", 20: "I'm Thirsty",
  21: "The Fruits", 22: "The Vegetables", 23: "Breakfast, Lunch, Dinner", 24: "I Want to Order", 25: "AR Verbs",
  26: "To Like", 27: "To Be (feelings and places)", 28: "ER Verbs", 29: "To Have", 30: "To Be (who and what you are)",
  31: "IR Verbs", 32: "To Go", 33: "To Say", 34: "When to Use the Preterite", 35: "Preterite: AR Verbs",
  36: "Preterite: ER and IR Verbs", 37: "Irregular Preterite", 38: "The Imperfect", 39: "Irregular Imperfect", 40: "Imperfect and Preterite",
  41: "Future Verbs", 42: "Irregular Future", 43: "The Conditional", 44: "The Irregular Conditional", 45: "Personal Pronouns",
  46: "Direct and Indirect Object Pronouns", 47: "Commands", 48: "Por or Para (both mean “for”)", 49: "The Subjunctive", 50: "Fun Phrases",
}

const PLACE_IN_SPANISH: Record<string, string> = {
  "Santa Ana Volcano": "Volcán de Santa Ana",
  "Monteverde Cloud Forest": "Bosque Nuboso de Monteverde",
  "Panama Canal": "Canal de Panamá",
  "Flamenco Beach": "Playa Flamenco",
  "Old Havana": "La Habana Vieja",
  "Cartagena Old Town": "Centro Histórico de Cartagena",
  "Angel Falls": "Salto Ángel",
  "Galápagos Islands": "Islas Galápagos",
  "Montevideo Rambla": "Rambla de Montevideo",
  "Iguazú Falls": "Cataratas del Iguazú",
}
/** A country's landmark by its Spanish name. */
export const placeInSpanish = (place: string) => PLACE_IN_SPANISH[place] ?? place
