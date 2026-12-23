(function (root) {
  // A: 20 singulars each; half from STOCK.words, half from STOCK.printOnly. The two papers share none.
  // B: the rest of each sentence after the two words he writes. C and D come from ROOMS_PRINT.
  const PAPERS = {
    1: {
      A: [
        ['bag', 'bags'], ['peach', 'peaches'], ['child', 'children'], ['country', 'countries'], ['sheep', 'sheep'],
        ['train', 'trains'], ['wife', 'wives'], ['policeman', 'policemen'], ['dress', 'dresses'], ['monkey', 'monkeys'],
        ['foot', 'feet'], ['superhero', 'superheroes'], ['home', 'homes'], ['salmon', 'salmon'], ['baby', 'babies'],
        ['beach', 'beaches'], ['tooth', 'teeth'], ['flower', 'flowers'], ['penknife', 'penknives'], ['snowman', 'snowmen']
      ],
      B: [
        ['a spider on the ceiling.', 'is'], ['three mice in the drawer.', 'are'], ['an ice cube in my glass.', 'is'],
        ['two fish in the sink.', 'are'], ['one deer behind the tree.', 'is'], ['some women at the bus stop.', 'are'],
        ['a fish on my plate.', 'is'], ['many geese in the park.', 'are'], ['an ant on my sandwich.', 'is'],
        ['clouds in the sky.', 'are']
      ]
    },
    2: {
      A: [
        ['pencil', 'pencils'], ['mouse', 'mice'], ['box', 'boxes'], ['birthday', 'birthdays'], ['fish', 'fish'],
        ['kiss', 'kisses'], ['shelf', 'shelves'], ['fireman', 'firemen'], ['story', 'stories'], ['table', 'tables'],
        ['woman', 'women'], ['tomato', 'tomatoes'], ['horse', 'horses'], ['moose', 'moose'], ['factory', 'factories'],
        ['hairbrush', 'hairbrushes'], ['man', 'men'], ['month', 'months'], ['werewolf', 'werewolves'], ['grandchild', 'grandchildren']
      ],
      B: [
        ['two sheep in the garage.', 'are'], ['a snake under the sofa.', 'is'], ['children on the roof.', 'are'],
        ['an old bicycle in the garden.', 'is'], ['many deer in the forest.', 'are'], ['one sheep near the gate.', 'is'],
        ['five geese on the road.', 'are'], ['a worm in my salad.', 'is'], ['two feet under the curtain.', 'are'],
        ['a kite in the tree.', 'is']
      ]
    }
  };
  if (typeof module !== 'undefined') module.exports = PAPERS; else root.PAPERS = PAPERS;
})(typeof window !== 'undefined' ? window : globalThis);
