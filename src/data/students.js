const photoModules = import.meta.glob('../studentsPhotos/*.jpg', {
  eager: true,
  import: 'default',
});

const CYRILLIC_TO_LATIN = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'yo',
  ж: 'j',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'x',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sh',
  ъ: '',
  ы: 'i',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ў: 'o',
  қ: 'q',
  ғ: 'g',
  ҳ: 'h',
};

export function toLatin(text) {
  return text
    .toLowerCase()
    .split('')
    .map((char) => CYRILLIC_TO_LATIN[char] ?? char)
    .join('');
}

function createSlug(firstName, lastName) {
  return `${toLatin(firstName)}-${toLatin(lastName)}`
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '');
}

function getPhotoUrl(fileName) {
  return photoModules[`../studentsPhotos/${fileName}`] ?? '';
}

// photo_8_2026-12-06_19-39-21.jpg is a duplicate of photo_3 (Абдуганиев Бехруз) and is excluded.
const RAW_STUDENTS = [
  { file: 'photo_1_2026-12-06_19-39-21.jpg', firstName: 'Милана', lastName: 'Новикова' },
  { file: 'photo_2_2026-12-06_19-39-21.jpg', firstName: 'Аброр', lastName: 'Авазов' },
  { file: 'photo_3_2026-12-06_19-39-21.jpg', firstName: 'Бехруз', lastName: 'Абдуганиев' },
  { file: 'photo_4_2026-12-06_19-39-21.jpg', firstName: 'Зиёда', lastName: 'Холмирзаева' },
  { file: 'photo_5_2026-12-06_19-39-21.jpg', firstName: 'Шукрия', lastName: 'Жураева' },
  { file: 'photo_6_2026-12-06_19-39-21.jpg', firstName: 'Солиха', lastName: 'Абдукахарова' },
  { file: 'photo_7_2026-12-06_19-39-21.jpg', firstName: 'Санжар', lastName: 'Юлдашев' },
  { file: 'photo_9_2026-12-06_19-39-21.jpg', firstName: 'Асад', lastName: 'Таджибаев' },
  { file: 'photo_10_2026-12-06_19-39-21.jpg', firstName: 'Ахад', lastName: 'Хусанбаев' },
  { file: 'photo_11_2026-12-06_19-39-21.jpg', firstName: 'Зинур', lastName: 'Шукруллаев' },
  { file: 'photo_12_2026-12-06_19-39-21.jpg', firstName: 'Александр', lastName: 'Ивлиев' },
  { file: 'photo_13_2026-12-06_19-39-21.jpg', firstName: 'Елена', lastName: 'Кандрашова' },
  { file: 'photo_14_2026-12-06_19-39-21.jpg', firstName: 'Фаррух', lastName: 'Хамдамов' },
  { file: 'photo_15_2026-12-06_19-39-21.jpg', firstName: 'Абдулазиз', lastName: 'Зокиров' },
  { file: 'photo_16_2026-12-06_19-39-21.jpg', firstName: 'Анасхон', lastName: 'Абдуллаев' },
  { file: 'photo_17_2026-12-06_19-39-21.jpg', firstName: 'Акбарали', lastName: 'Абдуганиев' },
  { file: 'photo_18_2026-12-06_19-39-21.jpg', firstName: 'Мухаммадюсуф', lastName: 'Бахтияров' },
  { file: 'photo_19_2026-12-06_19-39-21.jpg', firstName: 'Мухаммадкодир', lastName: 'Журабаев' },
  { file: 'photo_20_2026-12-06_19-39-21.jpg', firstName: 'Ахмадхожа', lastName: 'Анваров' },
  { file: 'photo_21_2026-12-06_19-39-21.jpg', firstName: 'Аброр', lastName: 'Ибрагимов' },
  { file: 'photo_22_2026-12-06_19-39-21.jpg', firstName: 'Мастура', lastName: 'Хакимжанова' },
  { file: 'photo_23_2026-12-06_19-39-21.jpg', firstName: 'Муштарий', lastName: 'Каримова' },
  { file: 'photo_24_2026-12-06_19-39-21.jpg', firstName: 'Зарина', lastName: 'Жуманалиева' },
  { file: 'photo_25_2026-12-06_19-39-21.jpg', firstName: 'Достон', lastName: 'Кодиржанов' },
  { file: 'photo_26_2026-12-06_19-39-21.jpg', firstName: 'Кумуш', lastName: 'Акпарова' },
  { file: 'photo_27_2026-12-06_19-39-21.jpg', firstName: 'Салима', lastName: 'Турсунахмадова' },
  { file: 'photo_28_2026-12-06_19-39-21.jpg', firstName: 'Юсуф', lastName: 'Рахимов' },
  { file: 'photo_29_2026-12-06_19-39-21.jpg', firstName: 'Диёр', lastName: 'Собиржанов' },
  { file: 'photo_30_2026-12-06_19-39-21.jpg', firstName: 'Мирзохид', lastName: 'Собиржанов' },
  { file: 'photo_31_2026-12-06_19-39-21.jpg', firstName: 'Маржона', lastName: 'Ботиралиева' },
  { file: 'photo_32_2026-12-06_19-39-21.jpg', firstName: 'Муштарий', lastName: 'Абдукаримова' },
  { file: 'photo_33_2026-12-06_19-39-21.jpg', firstName: 'Йосин', lastName: 'Алиев' },
  { file: 'photo_34_2026-12-06_19-39-21.jpg', firstName: 'Йосинхон', lastName: 'Мухидинов' },
];

export const students = RAW_STUDENTS.map(({ file, firstName, lastName }) => ({
  id: createSlug(firstName, lastName),
  firstName,
  lastName,
  fullName: `${lastName} ${firstName}`,
  latinSearchText: toLatin(`${lastName} ${firstName} ${firstName} ${lastName}`),
  photo: getPhotoUrl(file),
})).sort((a, b) => {
  const lastCompare = a.lastName.localeCompare(b.lastName, 'ru');
  if (lastCompare !== 0) return lastCompare;
  return a.firstName.localeCompare(b.firstName, 'ru');
});
