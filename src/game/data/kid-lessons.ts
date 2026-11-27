import type { KidLesson } from "../types";

/**
 * One 1:1 session per child. The reading content sits at that child's assessed
 * Foundational Literacy level, and the reactions are theirs alone — there is no
 * shared "well done" line, because there is no shared child.
 */
export const KID_LESSONS: KidLesson[] = [
  {
    id: "aarav",
    recap: {
      prompt: "Last week: the -ight words. Which one is spelt correctly?",
      options: ["lite", "light", "lightt"],
      answer: 1,
      right: "He shouts 'light!' before you finish reading the options and bounces in his chair.",
      wrong: "'Lite is fine, no?' He is already half standing. 'One ball, then the question.'",
    },
    concept: {
      title: "Read it in parts, not all at once",
      beats: [
        "Long words look scary because you try to swallow them whole. We are not swallowing today. We are cutting them in two.",
        "Wicket is 'wick' — then 'et'. Say 'wick'. Say 'et'. Now squash them: wicket. That is a word from your own game, and you already knew all of it.",
        "You do this with numbers already. 24 is 20 and 4. Words are no different. If a word feels long, do not rush it — cut it.",
      ],
    },
    worksheet: [
      {
        prompt: "Which is the right way to cut 'fifteen' into parts?",
        options: ["fif-teen", "fi-fteen", "fifte-en"],
        answer: 0,
        right: "He is out of his chair. 'Fif-teen. Done. Next.'",
        wrong: "He tries it again faster instead of slower. 'Fif... teen...' He looks up. 'Did I get it?'",
      },
      {
        prompt: "Cut it in parts, then squash it: 'crick' and 'et'. Which word is it?",
        options: ["cricket", "ticket", "crick"],
        answer: 0,
        right: "'Cricket!' He raises an imaginary bat for the whole room to see.",
        wrong: "'Ticket?' He frowns. 'That is not even in the game.' He hands you the imaginary bat to hold, which is a big honour.",
      },
    ],
    bye: "'Good session, {address}.' He is already at the door. 'Next Saturday I show you my straight drive. Okay? Okay.'",
  },
  {
    id: "meera",
    recap: {
      prompt: "Last week: a sentence ends with a full stop. Which one of these is a question?",
      options: ["The sky is grey.", "Is the sky grey?", "The sky grey is."],
      answer: 1,
      right: "She nods, and turns her notebook slightly so you can see she has written the question out neatly underneath.",
      wrong: "She goes quiet and covers the answer with her hand. 'It ends with a question mark,' she says, to the desk.",
    },
    concept: {
      title: "Where your voice goes down",
      beats: [
        "Read this quietly with me, just the two of us: 'The room was quiet.' Do you hear your voice falling at the end? That falling is the full stop doing its job.",
        "Now the same words with a question mark: 'Was the room quiet?' Different voice. Nothing else changed — only the mark at the end.",
        "Punctuation is just you breathing. You do not have to be loud to put the marks in the right places, and you do not have to look up.",
      ],
    },
    worksheet: [
      {
        prompt: "Read it in your head first: 'Meera opened her pencil box. The yellow pencil was there.' Where does the first sentence end?",
        options: ["After 'box'.", "After 'opened'.", "After 'there'."],
        answer: 0,
        right: "She underlines 'box' with her pencil, very lightly, and looks up. 'Because of the full stop.'",
        wrong: "She erases her underline and keeps looking at the page. You wait. 'After box,' she says eventually, almost to herself.",
      },
      {
        prompt: "The sentence is 'Is this your drawing?' How does your voice go at the end?",
        options: ["Up, because it is a question.", "Down, because it is a full stop.", "It stays flat all the way."],
        answer: 0,
        right: "She reads it to you in half a voice, and the question lifts at the end. Then she smiles at her own notebook.",
        wrong: "She goes still, the way she does when a room is listening. 'Up?' she offers, and waits to be told.",
      },
    ],
    bye: "'{Address}.' She tears a page out, folds it once, and pushes it across. It is the two of you on the floor with a pencil box. Then she is gone.",
  },
  {
    id: "kabir",
    recap: {
      prompt: "Last week: the letter m. Which sound does it make?",
      options: ["/m/, like a hum", "/s/, like a snake", "/t/, like a tap"],
      answer: 0,
      right: "He holds the 'mmmm' for a very long time, until two kids at the back start giggling.",
      wrong: "He turns it into a joke straight away. 'So it's a snake then?' He does the snake noise. He does not try /m/ again.",
    },
    concept: {
      title: "Three sounds, one word",
      beats: [
        "Your letters are all there, Kabir. You just have to walk them together. Three sounds, then it is a word.",
        "c... a... t. Slow, then fast. Cat. Not cuh-a-tuh. Cat.",
        "If it comes out wrong the first time, that is allowed. We say it again, properly, and then we can do the joke.",
      ],
    },
    worksheet: [
      {
        prompt: "Blend these sounds: /d/ /o/ /g/. Which word do they make?",
        options: ["dog", "dot", "dig"],
        answer: 0,
        right: "He does the dog noise straight after. 'Correct AND free sound effects.' He is delighted with himself.",
        wrong: "He laughs before you can say anything. 'I was doing a different dog.' Then, quieter: 'It's dog, I know.'",
      },
      {
        prompt: "Which word rhymes with 'cat'?",
        options: ["hat", "cap", "car"],
        answer: 0,
        right: "'Cat, hat, that.' He is almost rapping it, and the annoying thing is that it is correct.",
        wrong: "He picks 'cap', then hears it. 'No — cap has a p.' He tries again without being asked, which is new.",
      },
    ],
    bye: "'{Address}, why did the word go to school?' He answers himself. 'To get better letter!' He is still laughing on the way out.",
  },
  {
    id: "fatima",
    recap: {
      prompt: "Last week we worked out things the writer never said out loud. 'Ravi ran inside and shut the window.' What does that make most likely?",
      options: ["It had started to rain.", "Ravi was late for class.", "Ravi had forgotten his bag."],
      answer: 0,
      right: "She answers before you finish and gives her reason. 'Shutting a window means weather. It does not say rain, but it points at it.'",
      wrong: "She stops and reads it again. 'I picked the first one I saw. Read it, then answer.' She rebuilds it correctly on her own.",
    },
    concept: {
      title: "Because: putting the reason inside",
      beats: [
        "You can already read two separate sentences. Today we join them up with a reason sitting in the middle.",
        "'The ground was wet. We did not play.' Two sentences. Now: 'We did not play because the ground was wet.' One sentence, and the reason is inside it.",
        "'Because' points backwards at the reason. If you are not sure which half is the reason, ask yourself which part would not have happened on its own.",
      ],
    },
    worksheet: [
      {
        prompt: "Which sentence gives a reason?",
        options: [
          "I stayed back because Gopal was new.",
          "I stayed back after class.",
          "I stayed back and sat down.",
        ],
        answer: 0,
        right: "'Because,' she says, tapping the word. 'Two sentences for the price of one.'",
        wrong: "She looks at it, then points at the word herself. 'There is no because in the other two.' She has it now.",
      },
      {
        prompt: "'The taps were dry and the bucket was empty.' What does the sentence tell you?",
        options: [
          "There had been no water that morning.",
          "Someone had washed the floor.",
          "The children were playing outside.",
        ],
        answer: 0,
        right: "She taps the two clues in order. 'Dry and empty. Both point the same way.'",
        wrong: "'Maybe.' She reads it again and stops. 'Nothing about playing. I answered the sentence I wanted, not the one on the page.'",
      },
    ],
    bye: "'Same time next week, {address}. I'll bring the little ones.' She is already stacking the books.",
  },
  {
    id: "rohan",
    recap: {
      prompt: "Last week's spelling pattern. Which one is correct?",
      options: ["goal", "goel", "gole"],
      answer: 0,
      right: "He punches the air. 'Goal! One-nil to me.' He is waiting for the next question before you ask it.",
      wrong: "He groans like he has missed a penalty. 'Again. Go on, give me another one.' He genuinely wants the rematch.",
    },
    concept: {
      title: "Read it back before you shout it",
      beats: [
        "You read faster than anyone in this room, Rohan. Speed is not the problem. The problem is that you read the word you expected, not the word on the page.",
        "So there is one new rule: second read. Read your answer, then read it once more, slowly, out loud in your head.",
        "The second read is where you catch the missing letter. It takes three seconds and it wins you the point.",
      ],
    },
    worksheet: [
      {
        prompt: "Which spelling is correct?",
        options: ["friend", "frend", "freind"],
        answer: 0,
        right: "'F-R-I-E-N-D.' He spells it out and taps the desk twice. 'I read it twice. I did.'",
        wrong: "His head drops. 'I went with frend.' He does not need it explained. 'I know. Second read.'",
      },
      {
        prompt: "Which sentence has no mistake in it?",
        options: [
          "The ball hit the post and went in.",
          "The ball hitted the post and went in.",
          "The ball hit the post and wnt in.",
        ],
        answer: 0,
        right: "'Two words were wrong in the others.' He checks with his finger. 'Three seconds. I checked.'",
        wrong: "'Went is wnt?' He looks properly and pulls a face. 'See, I only read the first one.' He does the second read himself.",
      },
    ],
    bye: "'Rematch next week.' He is already outside. 'I checked my answers this time. You saw.'",
  },
  {
    id: "ananya",
    recap: {
      prompt: "Which of these is a full sentence?",
      options: ["The clouds moved slowly.", "Clouds slowly moving.", "Moved the clouds slowly."],
      answer: 0,
      right: "'It has a who and a did,' she says. She has been watching the sky through the door the whole time.",
      wrong: "She reads all three again, lips moving. 'The second one?' She hears the flat ending and nods. 'No. The first.'",
    },
    concept: {
      title: "The picture inside a sentence",
      beats: [
        "You read slowly, and everyone calls that slow. It is not. You are the one who sees the picture, so read at picture speed.",
        "Listen. 'A bird flew.' Now: 'A small grey bird flew over the wet roof.' Same bird. One of them gives you something to look at.",
        "The describing words are the paint. When you read, find the words that paint and give those a little more time.",
      ],
    },
    worksheet: [
      {
        prompt: "Read it slowly: 'A thin cloud sailed past the grey building.' Which word tells you what the cloud looked like?",
        options: ["thin", "sailed", "past"],
        answer: 0,
        right: "She stops and looks at the ceiling, then reads it again. 'Thin. Like the ones this morning.'",
        wrong: "She stops. 'Sailed is a good word, though.' She is not dodging it. 'Sailed is what it did. Thin is what it looked like.' She has corrected herself.",
      },
      {
        prompt: "Which sentence gives you the clearest picture?",
        options: [
          "A small yellow bird hopped along the ledge.",
          "The bird flew.",
          "There was a bird near the window.",
        ],
        answer: 0,
        right: "'Yellow. Small. Ledge.' She counts them on her fingers. 'I can see it. I can see exactly it.'",
        wrong: "She likes 'there was a bird'. 'Because it is quiet.' Then she looks again. 'But I can see the first one.'",
      },
    ],
    bye: "'{Address}, look — the cloud looks like a hand.' She waits until you see it too, and then goes off very happily.",
  },
  {
    id: "dev",
    recap: {
      prompt: "Last week's pattern. Which word has a long a sound?",
      options: ["cape", "cap", "cat"],
      answer: 0,
      right: "He does not say it. He writes 'cape' in the corner of his page and turns it round to show you.",
      wrong: "He taps 'cap' and shakes his head. 'Short. I know this one, actually.' He writes the answer out before you ask again.",
    },
    concept: {
      title: "The e that works from the end",
      beats: [
        "You are better at patterns than I am, so I will talk and you tell me when I am wrong.",
        "The rule: a short word, you put an e on the end, and the vowel inside says its own name. Mad becomes made. Bit becomes bite. Not becomes note.",
        "The e is never pronounced. It stands at the back and does the work, and nobody makes it say anything.",
      ],
    },
    worksheet: [
      {
        prompt: "Add an 'e' to 'kit'. Which word do you get?",
        options: ["kite", "kitt", "kitee"],
        answer: 0,
        right: "He writes it, looks at it, and says 'kite' under his breath — the first word he has read out loud all session.",
        wrong: "He puts the pen down. 'I don't have to read it out, do I.' A pause. 'Kite. Fine.' He writes it properly.",
      },
      {
        prompt: "Which word has a long i sound, like in 'site'?",
        options: ["sip", "pin", "pine"],
        answer: 2,
        right: "He finds the e in 'pine' straight away and ticks it. Written, not read aloud. It counts.",
        wrong: "He circles 'sip', then sees the missing e for himself. 'Pin and sip are short.' He fixes it without help.",
      },
    ],
    bye: "'Same time next week?' He says it to the chair, not to you. That is as close as he gets to saying he liked it.",
  },
  {
    id: "priya",
    recap: {
      prompt: "Last week's words. Which one means the same as 'enormous'?",
      options: ["huge", "tiny", "quick"],
      answer: 0,
      right: "'Huge. Like an enormous jamun.' She is already telling you about the jamun tree behind her building.",
      wrong: "'Tiny — no, that's the opposite one.' She corrects herself mid-sentence, which is the fastest correction in the room.",
    },
    concept: {
      title: "Say it in parts, write it in parts",
      beats: [
        "Your vocabulary is bigger than most of this class, Priya. The only thing running behind is your spelling.",
        "So do not spell a long word from the beginning. Say it, and cut it where it breaks. Hos-pi-tal. Um-brel-la. But-ter-fly.",
        "Write one part at a time. Three short words you can already spell, sitting in a row, holding hands.",
      ],
    },
    worksheet: [
      {
        prompt: "How would you cut 'butterfly' to help you spell it?",
        options: ["but-ter-fly", "butt-erf-ly", "bu-tter-fly"],
        answer: 0,
        right: "She says all three parts out loud and then writes them. She is quiet for four whole seconds, which for her is a personal best.",
        wrong: "'My middle one is lost.' She tries the parts out loud and hears it. 'But-ter-fly.' Then she writes it correctly.",
      },
      {
        prompt: "Say it in parts: 'be' and 'cause'. Which spelling matches what you said?",
        options: ["because", "becoz", "becouse"],
        answer: 0,
        right: "'Be-cause.' She splits it and grins. 'Like be and cause. I never saw that before.'",
        wrong: "'Becoz is what I thought it was.' She is not upset about it. 'It isn't, though.' She looks at the two parts and starts over.",
      },
    ],
    bye: "'{Address}, can I tell you one thing?' She tells you eleven things. The bell goes during the third one and she finishes the rest from the doorway.",
  },
  {
    id: "imran",
    recap: {
      prompt: "Which letter comes right after 'a' in the alphabet?",
      options: ["b", "d", "c"],
      answer: 0,
      right: "He is out of his chair. 'b! b! I know b!' He is already driving a bottle cap across the desk.",
      wrong: "He frowns at the letters. 'It's round like a ball,' he says — which is more letter thinking than he has done all session.",
    },
    concept: {
      title: "Every letter is a car",
      beats: [
        "The letter is b. It makes one sound: /b/, like a car going past. b. b. b.",
        "A ball is a b. A bus is a b. Brakes start with b, and you know all about brakes from that bottle cap.",
        "Do not sit still for this. Say /b/ and drive round the desk once. Three laps, then we write the letter three times, fast.",
      ],
    },
    worksheet: [
      {
        prompt: "Which of these starts with /b/?",
        options: ["bus", "cup", "mat"],
        answer: 0,
        right: "He knocks on the desk like a door. 'Bus. Beep beep.' The sound is right and so is the vehicle.",
        wrong: "He picks 'mat' and hears it. 'Mmm. That's not /b/.' He finds 'bus' himself and says it twice more, loudly.",
      },
      {
        prompt: "Which one is the letter 'b'?",
        options: ["d", "b", "p"],
        answer: 1,
        right: "He points at it, then draws the ball and the tall line in the air with his hand. 'Stick at the back.'",
        wrong: "He picks 'd', then turns the page sideways to fuss over it. 'They are the same but turned round.' He checks and points at the right one.",
      },
    ],
    bye: "'{Address}, next week we do wheels?' He is out the door and then back, briefly. 'B for brake!'",
  },
  {
    id: "lakshmi",
    recap: {
      prompt: "Last week: capital letters and full stops. Which sentence is written correctly?",
      options: ["The little boy sat down.", "the little boy sat down.", "The little boy sat Down."],
      answer: 0,
      right: "She finds the capital and the full stop with the end of her pencil, unbothered, and puts a neat tick beside it.",
      wrong: "She looks at it twice. 'Down doesn't need one.' She corrects it herself and slides the page back without mentioning it.",
    },
    concept: {
      title: "Capital letters: the door of the sentence",
      beats: [
        "A capital letter is how a sentence introduces itself. It tells you a new sentence has started before you have read a single word.",
        "Names take capitals too, all the way through. Gopal. Lakshmi. Saturday.",
        "That is the whole rule. Start of a sentence, and every name. It is one of the few things in reading that has no exceptions to remember.",
      ],
    },
    worksheet: [
      {
        prompt: "In 'on saturday, gopal came early', which word must start with a capital letter?",
        options: ["saturday", "came", "early"],
        answer: 0,
        right: "She says 'saturday' twice, the way she says the days for the little ones, and puts a careful capital S on her page.",
        wrong: "She points at 'gopal'. 'His also.' Then she reads it again and finds Saturday too. 'Both of them,' she says, which is exactly right.",
      },
      {
        prompt: "Which sentence has both capitals in the right places?",
        options: [
          "Lakshmi gave the biscuit to Gopal.",
          "lakshmi gave the biscuit to Gopal.",
          "Lakshmi gave the biscuit to gopal.",
        ],
        answer: 0,
        right: "'Two capitals,' she says, and counts them off. 'The start and the name.'",
        wrong: "She catches the start but not the name. 'His also?' She puts Gopal's capital in herself, before you can offer.",
      },
    ],
    bye: "She is already moving off to help someone. 'I'll come next week,' she says from the doorway. 'I'll be here.'",
  },
  {
    id: "arjun",
    recap: {
      prompt: "Last week we did the letter s. Which of these starts with /s/?",
      options: ["sun", "bird", "tree"],
      answer: 0,
      right: "He answers quietly and correctly, then glances at the window. 'Two sparrows,' he says.",
      wrong: "He goes still and you wait. 'I think it was sun,' he says, in a voice you have to lean in for.",
    },
    concept: {
      title: "Two letters, one sound",
      beats: [
        "In two minutes I am going to ask you one thing about this. You do not have to have it worked out before then.",
        "These are s and h, standing together. Apart they say /s/ and /h/. Together they say one new thing: sh.",
        "Say it with me for a moment — sh, the sound you would make to ask a room to be quiet, which is what you would want for a bird on the ledge.",
      ],
    },
    worksheet: [
      {
        prompt: "Put /sh/ with /e/ and /l/. Which word do you get?",
        options: ["shell", "sell", "shall"],
        answer: 0,
        right: "He says it under his breath first, then properly. 'Shell. Sh. Like a shell on the beach.'",
        wrong: "He looks at the options for a while. 'I said sell because I forgot the h.' He is not upset. He is just being exact.",
      },
      {
        prompt: "Which word has the /sh/ sound in it?",
        options: ["shop", "stop", "sock"],
        answer: 0,
        right: "He points at it without speaking, then, because he knows he is meant to, says 'shop' quietly.",
        wrong: "He picks 'stop' and hears the difference himself. 'Sh is two letters.' He tries 'shop' and gets it.",
      },
    ],
    bye: "He is watching the window again, and then, at the door: 'The sparrow came back. It came for the crumbs.' Then he is gone.",
  },
  {
    id: "zoya",
    recap: {
      prompt: "Blend it: /k/ /a/ /t/. Which word is it?",
      options: ["cat", "act", "tac"],
      answer: 0,
      right: "She still has your pencil in her hand. She writes a small cat in the corner of your notebook. No explanation given.",
      wrong: "She grins. 'Maybe it's tac.' Then she looks at it properly. 'No. Cat.' She moves the letters round with her finger and finds it herself.",
    },
    concept: {
      title: "Same letters, different order",
      beats: [
        "Clever people make a particular kind of mistake, Zoya. You read so fast that the letters are all there, just in the wrong places.",
        "Watch what happens when two letters change places. was becomes saw. on becomes no. tap becomes pat.",
        "Same letters, different word. When a word goes wrong, check the order before anything else. That is a checking job, and checking jobs are yours.",
      ],
    },
    worksheet: [
      {
        prompt: "Change the first letter of 'cap' to a 't'. Which word do you get?",
        options: ["tap", "pac", "cat"],
        answer: 0,
        right: "'Tap.' She checks the water tap beside her, satisfied. 'One letter. Whole new word.'",
        wrong: "She says 'pac' out loud and hears it. 'That's not a word.' She finds 'tap' on the second go, very quickly, which is exactly her strength.",
      },
      {
        prompt: "Which two words have the same letters, just in a different order?",
        options: ["stop and pots", "stop and step", "stop and shop"],
        answer: 0,
        right: "She picks the letters out one at a time — s, t, o, p — and matches them to p, o, t, s. 'Same letters. Hidden.' She loves it.",
        wrong: "'Step has an e,' she says, and then finds the answer herself. Then she refuses to give the pencil back for the rest of the session.",
      },
    ],
    bye: "'Your pencil.' She puts both hands up. 'It's your pencil.' It is behind her ear. She hands it back laughing and is gone.",
  },
  {
    id: "nikhil",
    recap: {
      prompt: "Quick one. Which letter does 'cricket' start with?",
      options: ["c", "k", "r"],
      answer: 0,
      right: "He looks up properly. 'C. And the k is in there as well.' He is not sure that was allowed, but he is right.",
      wrong: "'A cricket has no letters,' he says, deadpan. Then, quietly: 'C. Even I know that one.'",
    },
    concept: {
      title: "The first sound of a word",
      beats: [
        "We are not starting from the front of the alphabet today. That is a long road. We are starting with one sound you already know.",
        "Listen for the first sound. Bat. B. Ball. B. Boundary. B.",
        "Every word you meet this year starts with one sound. Find that one and the rest of the word gets easier to get at.",
      ],
    },
    worksheet: [
      {
        prompt: "Which letter does 'ball' start with?",
        options: ["b", "d", "p"],
        answer: 0,
        right: "'B.' He says it flatly, like it is no big deal, and then smiles at the wall. 'Boundary starts with b too.'",
        wrong: "He shrugs. 'I've missed so much, {address}.' You say the first sound of ball with him and he says 'b' by himself.",
      },
      {
        prompt: "Which letter does 'wicket' start with?",
        options: ["w", "v", "m"],
        answer: 0,
        right: "He says 'w', then, unprompted, 'wicket keeper'. He is still in the room, which was the whole job today.",
        wrong: "He guesses m, then hears it. 'W.' He is annoyed with himself for a second, and then writes it down without being asked.",
      },
    ],
    bye: "'See you next Saturday, {address}.' He is at the door, and then turns back. 'If I come.' He comes.",
  },
  {
    id: "sana",
    recap: {
      prompt: "Last week we answered by reading carefully. 'The shop was shut, so Meena walked home with the money still in her hand.' What does that tell you?",
      options: [
        "She could not buy what she wanted.",
        "She had forgotten her shopping list.",
        "She bought something cheap.",
      ],
      answer: 0,
      right: "She answers, then checks it against the sentence word by word before she lets herself be pleased. 'Shut. Money still there. Yes.'",
      wrong: "She stops. 'I only read the first two words.' She reads it properly and gets it, and does not look up when she gets it right.",
    },
    concept: {
      title: "Read it all, then answer",
      beats: [
        "You are ahead of your class, Sana. The next thing is not harder books. It is not answering too early.",
        "First read: just get the picture. Nobody is marked on a first read, and this page is a practice page.",
        "Second read: now you are allowed to have an answer. It is nearly always in the passage. If you find yourself guessing, the second sentence has not been read yet.",
      ],
    },
    worksheet: [
      {
        prompt: "'The plant on the windowsill had not been watered for a week. Its leaves had curled and gone yellow.' Why did the leaves change?",
        options: [
          "Because nobody had watered the plant.",
          "Because it was on a windowsill.",
          "Because the leaves were green.",
        ],
        answer: 0,
        right: "She finds the first sentence with her finger and then answers. 'I read everything first this time.' She says it like she has won something.",
        wrong: "She goes quiet and her eyes go shiny. You point at the first sentence. 'The plant had not been watered,' she reads. Then she answers it herself, very quietly.",
      },
      {
        prompt: "'Anil packed his bag the night before and set two alarms.' What does this suggest about Anil?",
        options: ["He wanted to be on time.", "He had lost something.", "He did not like mornings."],
        answer: 0,
        right: "'Two alarms is the clue,' she says. 'That is not a morning person. That is someone who does not want to be late.'",
        wrong: "She erases her answer before you can read it. 'There is no right one if it is a suggestion.' You read the sentence with her and let her find the two alarms.",
      },
    ],
    bye: "She closes her notebook without erasing anything on the last page. 'Thank you, {address}. Same time next week?'",
  },
  {
    id: "gopal",
    recap: {
      prompt: "Show me: which one is the letter 'a'?",
      options: ["a", "e", "o"],
      answer: 0,
      right: "He points at it, then points at it again so you are sure, and nods. He does not speak. He does not need to.",
      wrong: "He goes still and presses back into his chair. You point at 'a' and say it once. He watches your finger, and then his own finger comes out.",
    },
    concept: {
      title: "The very first letter",
      beats: [
        "No talking today. You do not have to say anything. We are only going to look at one letter.",
        "This is 'a'. It says /a/, like at the start of 'amma' and 'apple'. You copy me and then we stop.",
        "If you want to finish, put your hand flat on the desk like this, and we will finish. That is allowed.",
      ],
    },
    worksheet: [
      {
        prompt: "Show me: where is the letter 'b'?",
        options: ["d", "b", "p"],
        answer: 1,
        right: "He points at b. Then he takes your pencil and draws a b-shaped squiggle, very slowly, and shows you.",
        wrong: "He looks at the three letters for a long time, then at you. You put your finger on b. He puts his finger on top of yours.",
      },
      {
        prompt: "Which letter comes first in the alphabet?",
        options: ["a", "b", "c"],
        answer: 0,
        right: "He points to 'a', then copies it once, exactly the way you wrote it earlier. That is the whole win for today.",
        wrong: "He does not point. You write 'a' at the top of the page and 'b' underneath. He lines his pencil up under 'a' and copies it anyway.",
      },
    ],
    bye: "He waves from the doorway without a word. Halfway down the corridor he turns back and waves again.",
  },
];

const LESSON_BY_ID = new Map(KID_LESSONS.map((lesson) => [lesson.id, lesson]));

export function lessonFor(id: string): KidLesson | undefined {
  return LESSON_BY_ID.get(id);
}
