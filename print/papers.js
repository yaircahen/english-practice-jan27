(function (root) {
  // A: 20 singulars each; about half are words the game never uses. The two papers share none.
  // B: the rest of each sentence after the two words he writes. C and D come from ROOMS_PRINT.
  // E: a / an / some. No noun here is in the game's a / an / some cards, and each has one right answer.
  const PAPERS = {
    1: {
      A: [
        ['bag', 'bags'], ['peach', 'peaches'], ['child', 'children'], ['country', 'countries'], ['sheep', 'sheep'],
        ['train', 'trains'], ['wife', 'wives'], ['policeman', 'policemen'], ['dress', 'dresses'], ['monkey', 'monkeys'],
        ['foot', 'feet'], ['superhero', 'superheroes'], ['home', 'homes'], ['deer', 'deer'], ['baby', 'babies'],
        ['beach', 'beaches'], ['tooth', 'teeth'], ['flower', 'flowers'], ['leaf', 'leaves'], ['snowman', 'snowmen']
      ],
      B: [
        ['a spider on the ceiling.', 'is'], ['three mice in the drawer.', 'are'],
        ['two fish in the sink.', 'are'], ['an ice cube in my glass.', 'is'],
        ['some women at the bus stop.', 'are'], ['clouds in the sky.', 'are'],
        ['one deer behind the tree.', 'is'], ['a fish on my plate.', 'is'],
        ['many geese in the park.', 'are'], ['an ant on my sandwich.', 'is']
      ],
      E: [
        ['snake', 'a'], ['airport', 'an'], ['clouds', 'some'], ['snow', 'some'], ['big island', 'a'], ['policemen', 'some'],
        ['old bike', 'an'], ['wet grass', 'some'], ['kite', 'a'], ['actor', 'an'], ['old books', 'some'], ['air', 'some']
      ]
    },
    2: {
      A: [
        ['pencil', 'pencils'], ['mouse', 'mice'], ['box', 'boxes'], ['birthday', 'birthdays'], ['fish', 'fish'],
        ['kiss', 'kisses'], ['shelf', 'shelves'], ['fireman', 'firemen'], ['story', 'stories'], ['table', 'tables'],
        ['woman', 'women'], ['tomato', 'tomatoes'], ['horse', 'horses'], ['tree', 'trees'], ['factory', 'factories'],
        ['hairbrush', 'hairbrushes'], ['man', 'men'], ['month', 'months'], ['wolf', 'wolves'], ['grandchild', 'grandchildren']
      ],
      B: [
        ['two sheep in the garage.', 'are'], ['children on the roof.', 'are'],
        ['a snake under the sofa.', 'is'], ['many deer in the forest.', 'are'],
        ['an old bicycle in the garden.', 'is'], ['one sheep near the gate.', 'is'],
        ['a worm in my salad.', 'is'], ['five geese on the road.', 'are'],
        ['two feet under the curtain.', 'are'], ['a kite in the tree.', 'is']
      ],
      E: [
        ['artist', 'an'], ['homework', 'some'], ['train', 'a'], ['wolves', 'some'], ['easy game', 'an'], ['small ant', 'a'],
        ['soap', 'some'], ['orange flowers', 'some'], ['bird', 'a'], ['office', 'an'], ['rain', 'some'], ['trees', 'some']
      ]
    }
  };
  if (typeof module !== 'undefined') module.exports = PAPERS; else root.PAPERS = PAPERS;
})(typeof window !== 'undefined' ? window : globalThis);
