(function (root) {
  // Rows are [en, pl, he, emoji]; an emoji of '' means there is no good one.
  const list = (rows) => rows.map(([en, pl, he, e]) => (e === undefined ? { en, pl, he } : { en, pl, he, e }));
  // Rows are [t, e, n, he].
  const say = (be, rows) => rows.map(([t, e, n, he]) => ({ t, be, e, n, he }));

  const art = (ans, rows) => rows.map(([w, he, e]) => ({ t: `___ ${w}`, ans, he, e }));

  const STOCK = {
    words: {
      bag: { pl: 'bags', shape: 's', he: 'תיק', e: '🎒' },
      table: { pl: 'tables', shape: 's', he: 'שולחן', e: 'table' },
      home: { pl: 'homes', shape: 's', he: 'בית', e: '🏠' },
      month: { pl: 'months', shape: 's', he: 'חודש', e: '📅' },
      dress: { pl: 'dresses', shape: 'es', he: 'שמלה', e: '👗' },
      box: { pl: 'boxes', shape: 'es', he: 'קופסה', e: '📦' },
      dish: { pl: 'dishes', shape: 'es', he: 'צלחת', e: 'dish' },
      potato: { pl: 'potatoes', shape: 'oes', he: 'תפוח אדמה', e: '🥔' },
      tomato: { pl: 'tomatoes', shape: 'oes', he: 'עגבנייה', e: '🍅' },
      story: { pl: 'stories', shape: 'ies', he: 'סיפור', e: '📖' },
      baby: { pl: 'babies', shape: 'ies', he: 'תינוק', e: '👶' },
      monkey: { pl: 'monkeys', shape: 'ys', he: 'קוף', e: '🐒' },
      wife: { pl: 'wives', shape: 'ves', he: 'אישה (של מישהו)', e: '' },
      shelf: { pl: 'shelves', shape: 'ves', he: 'מדף', e: 'shelf' },
      foot: { pl: 'feet', shape: 'own', he: 'כף רגל', e: '🦶' },
      mouse: { pl: 'mice', shape: 'own', he: 'עכבר', e: '🐭' },
      woman: { pl: 'women', shape: 'own', he: 'אישה', e: '👩' },
      child: { pl: 'children', shape: 'own', he: 'ילד', e: '🧒' },
      goose: { pl: 'geese', shape: 'own', he: 'אווז', e: 'goose' },
      man: { pl: 'men', shape: 'own', he: 'איש', e: '👨' },
      tooth: { pl: 'teeth', shape: 'own', he: 'שן', e: '🦷' },
      sheep: { pl: 'sheep', shape: 'same', he: 'כבשה', e: '🐑' },
      deer: { pl: 'deer', shape: 'same', he: 'אייל', e: '🦌' },
      fish: { pl: 'fish', shape: 'same', he: 'דג', e: '🐟' }
    },

    shapes: {
      s: list([
        ['cat', 'cats', 'חתול', '🐱'], ['dog', 'dogs', 'כלב', '🐶'], ['crab', 'crabs', 'סרטן', '🦀'],
        ['moon', 'moons', 'ירח', '🌙'], ['shell', 'shells', 'צדף', '🐚'], ['lamp', 'lamps', 'מנורה', '💡'],
        ['chair', 'chairs', 'כיסא', '🪑'], ['door', 'doors', 'דלת', '🚪'], ['hat', 'hats', 'כובע', '🎩'],
        ['cup', 'cups', 'ספל', '☕'], ['star', 'stars', 'כוכב', '⭐'], ['flag', 'flags', 'דגל', '🚩'],
        ['ball', 'balls', 'כדור', '⚽'], ['book', 'books', 'ספר', '📕'], ['clock', 'clocks', 'שעון קיר', '🕰️'],
        ['sock', 'socks', 'גרב', '🧦']
      ]),
      es: list([
        ['address', 'addresses', 'כתובת', ''], ['glass', 'glasses', 'כוס', '🥛'], ['class', 'classes', 'כיתה', ''],
        ['princess', 'princesses', 'נסיכה', '👸'],
        ['fox', 'foxes', 'שועל', '🦊'], ['lunchbox', 'lunchboxes', 'קופסת אוכל', '🍱'],
        ['mailbox', 'mailboxes', 'תיבת דואר', '📫'], ['toolbox', 'toolboxes', 'ארגז כלים', '🧰'],
        ['brush', 'brushes', 'מברשת', '🖌️'], ['toothbrush', 'toothbrushes', 'מברשת שיניים', ''],
        ['bush', 'bushes', 'שיח', ''], ['wish', 'wishes', 'משאלה', '🌠'],
        ['watch', 'watches', 'שעון יד', '⌚'], ['bench', 'benches', 'ספסל', ''],
        ['sandwich', 'sandwiches', 'כריך', '🥪'], ['witch', 'witches', 'מכשפה', '🧙‍♀️']
      ]),
      oes: list([
        ['hero', 'heroes', 'גיבור', '🦸'], ['echo', 'echoes', 'הד', ''], ['torpedo', 'torpedoes', 'טורפדו', '']
      ]),
      ies: list([
        ['puppy', 'puppies', 'גור כלבים', ''], ['bunny', 'bunnies', 'ארנבון', '🐰'], ['pony', 'ponies', 'פוני', '🐴'],
        ['fly', 'flies', 'זבוב', ''], ['butterfly', 'butterflies', 'פרפר', '🦋'], ['cherry', 'cherries', 'דובדבן', '🍒'],
        ['strawberry', 'strawberries', 'תות', '🍓'], ['lady', 'ladies', 'גברת', ''], ['family', 'families', 'משפחה', '👪'],
        ['city', 'cities', 'עיר', '🏙️'], ['party', 'parties', 'מסיבה', '🎉'], ['library', 'libraries', 'ספרייה', '📚'],
        ['daisy', 'daisies', 'חיננית', '🌼'], ['teddy', 'teddies', 'דובי', '🧸'], ['diary', 'diaries', 'יומן', '📔'],
        ['ferry', 'ferries', 'מעבורת', '⛴️']
      ]),
      ys: list([
        ['key', 'keys', 'מפתח', '🔑'], ['toy', 'toys', 'צעצוע', '🪀'], ['boy', 'boys', 'בן', '👦'],
        ['day', 'days', 'יום', '☀️'], ['tray', 'trays', 'מגש', ''], ['donkey', 'donkeys', 'חמור', ''],
        ['turkey', 'turkeys', 'תרנגול הודו', '🦃'], ['chimney', 'chimneys', 'ארובה', ''],
        ['holiday', 'holidays', 'חג', ''], ['cowboy', 'cowboys', 'קאובוי', '🤠'], ['play', 'plays', 'הצגה', '🎭']
      ]),
      ves: list([
        ['knife', 'knives', 'סכין', '🔪'], ['leaf', 'leaves', 'עלה', '🍃'], ['wolf', 'wolves', 'זאב', '🐺'],
        ['scarf', 'scarves', 'צעיף', '🧣'],
        ['loaf', 'loaves', 'כיכר לחם', '🍞'], ['thief', 'thieves', 'גנב', ''], ['elf', 'elves', 'שדון', '🧝'],
        ['calf', 'calves', 'עגל', ''], ['half', 'halves', 'חצי', ''], ['life', 'lives', 'חיים', ''],
        ['bookshelf', 'bookshelves', 'כוננית ספרים', '']
      ])
    },

    there: {
      a: say('is', [
        ['___ a crab in the box.', '🦀', 1, 'יש סרטן בתוך הקופסה.'],
        ['___ a hat on the lamp.', '🎩', 1, 'יש כובע על המנורה.'],
        ['___ a shoe in the teapot.', '👟', 1, 'יש נעל בתוך הקומקום.'],
        ['___ a cat under the bed.', '🐱', 1, 'יש חתול מתחת למיטה.'],
        ['___ a key behind the clock.', '🔑', 1, 'יש מפתח מאחורי השעון.'],
        ['___ a shell near the door.', '🐚', 1, 'יש צדף ליד הדלת.'],
        ['___ a ball between the chairs.', '⚽', 1, 'יש כדור בין הכיסאות.'],
        ['___ a shark in front of the window.', '🦈', 1, 'יש כריש לפני החלון.'],
        ['___ a banana on my head.', '🍌', 1, 'יש בננה על הראש שלי.'],
        ['___ a turtle in the bath.', '🐢', 1, 'יש צב באמבטיה.'],
        ['___ a spoon in my shoe.', '🥄', 1, 'יש כפית בתוך הנעל שלי.'],
        ['___ a frog on the pillow.', '🐸', 1, 'יש צפרדע על הכרית.'],
        ['___ a whale behind the house.', '🐳', 1, 'יש לווייתן מאחורי הבית.'],
        ['___ a cake under the chair.', '🎂', 1, 'יש עוגה מתחת לכיסא.'],
        ['___ a lamp near the map.', '💡', 1, 'יש מנורה ליד המפה.']
      ]),
      an: say('is', [
        ['___ an egg in the hat.', '🥚', 1, 'יש ביצה בתוך הכובע.'],
        ['___ an apple on the clock.', '🍎', 1, 'יש תפוח על השעון.'],
        ['___ an anchor under the table.', '⚓', 1, 'יש עוגן מתחת לשולחן.'],
        ['___ an insect behind the door.', '🐞', 1, 'יש חרק מאחורי הדלת.'],
        ['___ an orange in the sock.', '🍊', 1, 'יש תפוז בתוך הגרב.'],
        ['___ an old map on the wall.', '🗺️', 1, 'יש מפה ישנה על הקיר.'],
        ['___ an umbrella near the bath.', '☂️', 1, 'יש מטרייה ליד האמבטיה.'],
        ['___ an owl on the chair.', '🦉', 1, 'יש ינשוף על הכיסא.'],
        ['___ an ant in the cup.', '🐜', 1, 'יש נמלה בתוך הספל.'],
        ['___ an envelope on the pillow.', '✉️', 1, 'יש מעטפה על הכרית.'],
        ['___ an elephant in front of the house.', '🐘', 1, 'יש פיל לפני הבית.'],
        ['___ an onion between the pillows.', '🧅', 1, 'יש בצל בין הכריות.'],
        ['___ an empty bottle under the mat.', '', 1, 'יש בקבוק ריק מתחת לשטיחון.'],
        ['___ an orange hat on the map.', '', 1, 'יש כובע כתום על המפה.']
      ]),
      one: say('is', [
        ['___ one candle on the cake.', '🕯️', 1, 'יש נר אחד על העוגה.'],
        ['___ one boot under the bed.', '👢', 1, 'יש מגף אחד מתחת למיטה.'],
        ['___ one crab in the bath.', '🦀', 1, 'יש סרטן אחד באמבטיה.'],
        ['___ one hat on the door.', '🎩', 1, 'יש כובע אחד על הדלת.'],
        ['___ one lemon in the soup.', '🍋', 1, 'יש לימון אחד בתוך המרק.'],
        ['___ one mushroom on my hat.', '🍄', 1, 'יש פטרייה אחת על הכובע שלי.'],
        ['___ one balloon near the lamp.', '🎈', 1, 'יש בלון אחד ליד המנורה.'],
        ['___ one duck behind the box.', '🦆', 1, 'יש ברווז אחד מאחורי הקופסה.'],
        ['___ one chair in front of the door.', '🪑', 1, 'יש כיסא אחד לפני הדלת.'],
        ['___ one carrot between the shoes.', '🥕', 1, 'יש גזר אחד בין הנעליים.'],
        ['___ one bell under the table.', '🔔', 1, 'יש פעמון אחד מתחת לשולחן.'],
        ['___ one snail on the window.', '🐌', 1, 'יש חילזון אחד על החלון.'],
        ['___ one coin in the sock.', '🪙', 1, 'יש מטבע אחד בתוך הגרב.'],
        ['___ one robot near the box.', '🤖', 1, 'יש רובוט אחד ליד הקופסה.']
      ]),
      same1: say('is', [
        ['___ a sheep on the bed.', '🐑', 1, 'יש כבשה על המיטה.'],
        ['___ a fish in the teapot.', '🐟', 1, 'יש דג בתוך הקומקום.'],
        ['___ a deer behind the door.', '🦌', 1, 'יש אייל מאחורי הדלת.'],
        ['___ one sheep in the bath.', '🐑', 1, 'יש כבשה אחת באמבטיה.'],
        ['___ one fish in my boot.', '🐟', 1, 'יש דג אחד בתוך המגף שלי.'],
        ['___ one deer on the bridge.', '🦌', 1, 'יש אייל אחד על הגשר.'],
        ['___ a sheep under the table.', '🐑', 1, 'יש כבשה מתחת לשולחן.'],
        ['___ a fish on the chair.', '🐟', 1, 'יש דג על הכיסא.'],
        ['___ a deer near the lamp.', '🦌', 1, 'יש אייל ליד המנורה.'],
        ['___ a sheep in front of the clock.', '🐑', 1, 'יש כבשה לפני השעון.'],
        ['___ a fish between the books.', '🐟', 1, 'יש דג בין הספרים.'],
        ['___ one sheep behind the box.', '🐑', 1, 'יש כבשה אחת מאחורי הקופסה.'],
        ['___ a fish in my hat.', '🐟', 1, 'יש דג בתוך הכובע שלי.'],
        ['___ one deer in the kitchen.', '🦌', 1, 'יש אייל אחד במטבח.']
      ]),
      some: say('are', [
        ['___ some crabs in my bed.', '🦀', 3, 'יש כמה סרטנים במיטה שלי.'],
        ['___ some shells on the table.', '🐚', 4, 'יש כמה צדפים על השולחן.'],
        ['___ some socks under the chair.', '🧦', 2, 'יש כמה גרביים מתחת לכיסא.'],
        ['___ some stars behind the house.', '⭐', 5, 'יש כמה כוכבים מאחורי הבית.'],
        ['___ some cookies in the hat.', '🍪', 3, 'יש כמה עוגיות בתוך הכובע.'],
        ['___ some keys near the box.', '🔑', 3, 'יש כמה מפתחות ליד הקופסה.'],
        ['___ some frogs in the bath.', '🐸', 3, 'יש כמה צפרדעים באמבטיה.'],
        ['___ some balloons in front of the window.', '🎈', 4, 'יש כמה בלונים לפני החלון.'],
        ['___ some coins between the pillows.', '🪙', 5, 'יש כמה מטבעות בין הכריות.'],
        ['___ some bananas on the lamp.', '🍌', 3, 'יש כמה בננות על המנורה.'],
        ['___ some turtles under the mat.', '🐢', 3, 'יש כמה צבים מתחת לשטיחון.'],
        ['___ some boots behind the door.', '👢', 4, 'יש כמה מגפיים מאחורי הדלת.'],
        ['___ some carrots in the teapot.', '🥕', 3, 'יש כמה גזרים בתוך הקומקום.'],
        ['___ some snails on the map.', '🐌', 4, 'יש כמה חלזונות על המפה.']
      ]),
      manyS: say('are', [
        ['___ three boats near the bridge.', '⛵', 3, 'יש שלוש סירות ליד הגשר.'],
        ['___ books on the bed.', '📕', 3, 'יש ספרים על המיטה.'],
        ['___ two crabs in the box.', '🦀', 2, 'יש שני סרטנים בתוך הקופסה.'],
        ['___ hats under the table.', '🎩', 3, 'יש כובעים מתחת לשולחן.'],
        ['___ five spoons in the bath.', '🥄', 5, 'יש חמש כפיות באמבטיה.'],
        ['___ four ducks behind the door.', '🦆', 4, 'יש ארבעה ברווזים מאחורי הדלת.'],
        ['___ shells on my pillow.', '🐚', 3, 'יש צדפים על הכרית שלי.'],
        ['___ two cats in front of the lamp.', '🐱', 2, 'יש שני חתולים לפני המנורה.'],
        ['___ six eggs in my hat.', '🥚', 6, 'יש שש ביצים בתוך הכובע שלי.'],
        ['___ balls between the boxes.', '⚽', 3, 'יש כדורים בין הקופסאות.'],
        ['___ seven candles near the map.', '🕯️', 7, 'יש שבעה נרות ליד המפה.'],
        ['___ two keys on the clock.', '🔑', 2, 'יש שני מפתחות על השעון.'],
        ['___ frogs under the pillow.', '🐸', 3, 'יש צפרדעים מתחת לכרית.'],
        ['___ eight socks on the elephant.', '🧦', 4, 'יש שמונה גרביים על הפיל.']
      ]),
      noS: say('are', [
        ['___ two men on the bridge.', '👨', 2, 'יש שני גברים על הגשר.'],
        ['___ women near the door.', '👩', 3, 'יש נשים ליד הדלת.'],
        ['___ three children under the table.', '🧒', 3, 'יש שלושה ילדים מתחת לשולחן.'],
        ['___ mice in my boot.', '🐭', 3, 'יש עכברים בתוך המגף שלי.'],
        ['___ two feet behind the box.', '🦶', 2, 'יש שתי כפות רגליים מאחורי הקופסה.'],
        ['___ teeth in the soup.', '🦷', 4, 'יש שיניים בתוך המרק.'],
        ['___ geese on my bed.', 'goose', 3, 'יש אווזים על המיטה שלי.'],
        ['___ four mice on the clock.', '🐭', 4, 'יש ארבעה עכברים על השעון.'],
        ['___ men in the bath.', '👨', 3, 'יש גברים באמבטיה.'],
        ['___ two women between the chairs.', '👩', 2, 'יש שתי נשים בין הכיסאות.'],
        ['___ children in front of the window.', '🧒', 3, 'יש ילדים לפני החלון.'],
        ['___ five geese behind the house.', 'goose', 5, 'יש חמישה אווזים מאחורי הבית.'],
        ['___ three teeth under the pillow.', '🦷', 3, 'יש שלוש שיניים מתחת לכרית.'],
        ['___ feet under the mat.', '🦶', 2, 'יש כפות רגליים מתחת לשטיחון.']
      ]),
      sameMany: say('are', [
        ['___ two sheep on the bed.', '🐑', 2, 'יש שתי כבשים על המיטה.'],
        ['___ three fish in the bath.', '🐟', 3, 'יש שלושה דגים באמבטיה.'],
        ['___ four deer near the door.', '🦌', 4, 'יש ארבעה איילים ליד הדלת.'],
        ['___ many fish behind the window.', '🐟', 8, 'יש הרבה דגים מאחורי החלון.'],
        ['___ five sheep under the table.', '🐑', 5, 'יש חמש כבשים מתחת לשולחן.'],
        ['___ two deer in the box.', '🦌', 2, 'יש שני איילים בתוך הקופסה.'],
        ['___ many sheep on the bridge.', '🐑', 8, 'יש הרבה כבשים על הגשר.'],
        ['___ six fish in my bed.', '🐟', 6, 'יש שישה דגים במיטה שלי.'],
        ['___ three deer behind the lamp.', '🦌', 3, 'יש שלושה איילים מאחורי המנורה.'],
        ['___ two fish in my shoes.', '🐟', 2, 'יש שני דגים בתוך הנעליים שלי.'],
        ['___ four sheep in front of the clock.', '🐑', 4, 'יש ארבע כבשים לפני השעון.'],
        ['___ many deer near the house.', '🦌', 8, 'יש הרבה איילים ליד הבית.'],
        ['___ seven fish between the pillows.', '🐟', 7, 'יש שבעה דגים בין הכריות.'],
        ['___ three sheep in the kitchen.', '🐑', 3, 'יש שלוש כבשים במטבח.']
      ])
    },

    // a / an / some: rows are [what comes after the gap, he, emoji]. mass: things nobody counts, also with some.
    // Nothing here is true with two answers, so no fish, sheep, deer or coffee, and no single food that also comes as some.
    art: {
      a: art('a', [
        ['door', 'דלת', '🚪'], ['hat', 'כובע', '🎩'], ['robot', 'רובוט', '🤖'], ['bridge', 'גשר', '🌉'],
        ['key', 'מפתח', '🔑'], ['whale', 'לווייתן', '🐳'], ['spoon', 'כפית', '🥄'], ['drum', 'תוף', '🥁'],
        ['mouse', 'עכבר', '🐭'], ['goose', 'אווז', 'goose'], ['boat', 'סירה', '⛵'], ['big egg', 'ביצה גדולה', '🥚'],
        ['red apple', 'תפוח אדום', '🍎'], ['small owl', 'ינשוף קטן', '🦉'], ['wet umbrella', 'מטרייה רטובה', '☂️'],
        ['window', 'חלון', '🪟'], ['ruler', 'סרגל', '📏'], ['dinosaur', 'דינוזאור', '🦕'], ['present', 'מתנה', '🎁'],
        ['city', 'עיר', '🏙️'], ['roof', 'גג', ''], ['long arm', 'זרוע ארוכה', '💪'], ['new envelope', 'מעטפה חדשה', '✉️']
      ]),
      an: art('an', [
        ['orange', 'תפוז', '🍊'], ['arm', 'זרוע', '💪'], ['anchor', 'עוגן', '⚓'], ['elephant', 'פיל', '🐘'],
        ['ant', 'נמלה', '🐜'], ['owl', 'ינשוף', '🦉'], ['envelope', 'מעטפה', '✉️'], ['insect', 'חרק', '🐞'],
        ['island', 'אי', '🏝️'], ['eye', 'עין', '👁️'], ['orange hat', 'כובע כתום', ''], ['old map', 'מפה ישנה', '🗺️'],
        ['empty box', 'קופסה ריקה', '📦'], ['ugly sock', 'גרב מכוערת', '🧦'], ['angry crab', 'סרטן כועס', '🦀'],
        ['umbrella', 'מטרייה', '☂️'], ['igloo', 'איגלו', ''], ['apple', 'תפוח', '🍎'], ['egg', 'ביצה', '🥚'],
        ['open door', 'דלת פתוחה', '🚪'], ['old robot', 'רובוט ישן', '🤖'], ['empty city', 'עיר ריקה', '🏙️'], ['orange key', 'מפתח כתום', '']
      ]),
      some: art('some', [
        ['keys', 'מפתחות', '🔑'], ['bananas', 'בננות', '🍌'], ['eggs', 'ביצים', '🥚'], ['ants', 'נמלים', '🐜'],
        ['boxes', 'קופסאות', '📦'], ['babies', 'תינוקות', '👶'], ['potatoes', 'תפוחי אדמה', '🥔'], ['leaves', 'עלים', '🍃'],
        ['women', 'נשים', '👩'], ['geese', 'אווזים', 'goose'], ['feet', 'כפות רגליים', '🦶'], ['onions', 'בצלים', '🧅'],
        ['old maps', 'מפות ישנות', '🗺️'], ['elephants', 'פילים', '🐘'], ['big spoons', 'כפיות גדולות', '🥄'],
        ['children', 'ילדים', '🧒'], ['teeth', 'שיניים', '🦷'], ['mice', 'עכברים', '🐭'], ['men', 'גברים', '👨'],
        ['notebooks', 'מחברות', '📓'], ['animals', 'בעלי חיים', '🐾'], ['tomatoes', 'עגבניות', '🍅'], ['apples', 'תפוחים', '🍎'],
        ['oranges', 'תפוזים', '🍊'], ['umbrellas', 'מטריות', '☂️']
      ]),
      mass: art('some', [
        ['water', 'מים', '💧'], ['milk', 'חלב', '🥛'], ['sand', 'חול', '🏖️'], ['money', 'כסף', '💰'],
        ['juice', 'מיץ', '🧃'], ['rice', 'אורז', '🍚'], ['bread', 'לחם', '🍞'], ['sugar', 'סוכר', ''],
        ['salt', 'מלח', '🧂'], ['butter', 'חמאה', '🧈'], ['honey', 'דבש', '🍯'], ['music', 'מוזיקה', '🎵'],
        ['orange juice', 'מיץ תפוזים', '🧃'], ['ice', 'קרח', '🧊'], ['old bread', 'לחם ישן', '🍞']
      ])
    },

    printOnly: {
      s: list([['train', 'trains', 'רכבת'], ['pencil', 'pencils', 'עיפרון'], ['flower', 'flowers', 'פרח'], ['horse', 'horses', 'סוס'], ['tree', 'trees', 'עץ']]),
      es: list([['peach', 'peaches', 'אפרסק'], ['beach', 'beaches', 'חוף ים'], ['hairbrush', 'hairbrushes', 'מברשת שיער'], ['kiss', 'kisses', 'נשיקה'], ['sandbox', 'sandboxes', 'ארגז חול']]),
      oes: list([['superhero', 'superheroes', 'גיבור על']]),
      ies: list([['country', 'countries', 'מדינה'], ['factory', 'factories', 'מפעל'], ['dictionary', 'dictionaries', 'מילון'], ['army', 'armies', 'צבא']]),
      ys: list([['journey', 'journeys', 'מסע'], ['birthday', 'birthdays', 'יום הולדת'], ['essay', 'essays', 'חיבור'], ['valley', 'valleys', 'עמק']]),
      ves: list([['penknife', 'penknives', 'אולר'], ['werewolf', 'werewolves', 'איש זאב'], ['midwife', 'midwives', 'מיילדת'], ['housewife', 'housewives', 'עקרת בית']]),
      own: list([['fireman', 'firemen', 'כבאי'], ['policeman', 'policemen', 'שוטר'], ['snowman', 'snowmen', 'איש שלג'], ['grandchild', 'grandchildren', 'נכד']]),
      same: list([['salmon', 'salmon', 'סלמון'], ['moose', 'moose', 'אייל קורא']])
    }
  };

  if (typeof module !== 'undefined') module.exports = STOCK; else root.STOCK = STOCK;
})(typeof window !== 'undefined' ? window : globalThis);
