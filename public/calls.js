// Every pack is 90 lines, one per number, in order: an emoji, a space, the call.
// To add a pack, copy one of these and change the words. `npm test` checks it.
const pack = (name, about, text) => ({
  name,
  about,
  calls: text.trim().split('\n').map((l) => {
    const i = l.indexOf(' ');
    return { icon: l.slice(0, i), text: l.slice(i + 1) };
  }),
});

export const PACKS = {
  classic: pack('Bingo hall classics', 'The traditional British calls', `
👁️ Kelly's eye
🦆 One little duck
☕ Cup of tea
🚪 Knock at the door
🕺 Man alive
🥚 Half a dozen
🍀 Lucky seven
🏡 Garden gate
🩺 Doctor's orders
🏛️ Prime Minister's den
🦵 Legs eleven
📦 One dozen
🐈‍⬛ Unlucky for some
💘 Valentine's Day
🤓 Young and keen
💋 Never been kissed
👑 Dancing queen
🍺 Coming of age
👋 Goodbye teens
🎯 One score
🔑 Key of the door
🦆 Two little ducks
🐑 The Lord is my shepherd
🥚 Two dozen
🤿 Duck and dive
🍬 Pick and mix
😇 Gateway to heaven
🥴 In a state
🌅 Rise and shine
💃 Dirty Gertie
🏃 Get up and run
👞 Buckle my shoe
🐟 Fish, chips and peas
🥣 Ask for more
🪩 Jump and jive
📦 Three dozen
➕ More than eleven
🎂 Christmas cake
🪜 Those famous steps
🎉 Life begins
🎈 Time for fun
🍯 Winnie the Pooh
🧎 Down on your knees
🩲 Droopy drawers
🛣️ Halfway there
🃏 Up to tricks
🧮 Four and seven
📦 Four dozen
👮 PC forty-nine
🏏 Half a century
👍 Tweak of the thumb
📅 Weeks in a year
🌳 Stuck in the tree
🧹 Clean the floor
🐍 Snakes alive
👗 Was she worth it?
🥫 Heinz varieties
⏳ Make them wait
🚂 The Brighton line
📦 Five dozen
🥐 Baker's bun
🎩 Tickety-boo
🪶 Tickle me
🧓 Almost retired
👵 Old age pension
🚆 Clickety-click
💒 Made in heaven
🤝 Pick a mate
🙃 Either way up
🕰️ Three score and ten
🥁 Bang on the drum
📦 Six dozen
🐝 Queen bee
🍭 Candy store
💪 Strive and strive
🎺 Seventy-six trombones
🕶️ Sunset Strip
🪜 Thirty-nine more steps
🎤 One more time
🌍 Around the world
🛑 Stop and run
➡️ Straight on through
🫖 Time for tea
📦 Seven dozen
🎶 Staying alive
🥅 Between the sticks
🏖️ Torquay in Devon
👯 Two fat ladies
🏁 Nearly there
🔝 Top of the shop`),

  british: pack('Terribly British', 'Tea, queues and mild annoyance', `
🍞 First crust, nobody wants one
🚻 Popping to the loo
🫖 Put the kettle on for me
🚪 Cold caller at the door
🚗 Reverse off the drive
🧱 Wobbly garden bricks
🚐 Caravan in Devon
🚌 Replacement bus, running late
🌧️ It'll brighten up, it's fine
🏟️ England lose on pens again
🥪 Meal deal at eleven
🧦 Christmas socks, one dozen
🐈‍⬛ Mustn't grumble, unlucky
💐 Garage flowers for Valentine's
🧀 Cheddar's gone a bit green
🍪 Whole packet, no regrets
👑 Queen of the queue
🍻 First legal pint
🧥 You'll need a coat, teen
😤 A score to settle with next door
☀️ Shirts off, there's sun
🧍 Two people? Form a queue
🅿️ Sunday parking's free
🥧 Just one pork pie more
🎄 Christmas Day, chocolates for five
🌦️ Four seasons, one day, pick a mix
🍦 Ninety-nine with a flake? Heaven
📮 Sorry we missed you, mate
🍷 Ooh, go on then, a small wine
👕 Whites came out dirty
🍔 Burnt burger in a bun
🥾 Muddy shoe
🍟 Chips, curry sauce and peas
🛋️ Dad's asleep, hear him snore
🛞 Pothole on the A35
🔧 A bodge is still a fix
🌡️ Too hot at thirty-seven
🍽️ Who's scraped my plate?
🚆 Leaves on the line
🛒 Bag for life begins
📺 One more episode, then I'm done
🐦 Seagull nicked my chips too
📱 One per cent battery
🪟 Draught under the door
😬 Awkward wave, half alive
🥔 Bag of crisps, all the mix
⛱️ Windbreak up by eleven
🙋 Sorry, was I in your way, mate?
☎️ Your call is important, hold the line
🪙 Found fifty pence, nifty
🥯 Is it a roll, a bap or a bun?
🎭 Panto! It's behind you
🔌 Who's touched the thermostat? Not me
🧽 Mind out, I've just done that floor
🚙 Fifty-five and in the middle lane
🏚️ A right old fix
🫘 Beanz on toast at seven
🚦 Temporary lights, please wait
😐 How are you? Yeah, fine
🛠️ DIY shop at sixty
🌂 Umbrella's inside out, that's done
🧺 Washing's out, sky's not blue
🐕 The dog ate my tea
💷 How much? It was cheaper before
🎟️ Free bus pass has arrived
🥁 Clickety hips
⛪ Vicar's raffle, heaven
🍛 Extra poppadoms, mate
🤭 Ooh, matron
🗣️ Back in my day, seventy
🌞 Barbecue's on, there goes the sun
🥶 Paddling pool's turned blue
🍓 Strawberries on centre court for three
🏪 Self-checkout wants one item more
🚿 Shower's cold, look alive
🎇 Damp sparklers and matchsticks
🧳 Towel on the lounger by seven
🗑️ Bin day! Quick, the gate!
🫗 Mum's special occasion wine
🎩 Lord and Lady Eighty
🥮 Last Jaffa Cake, gone
🧴 Factor eighty and still red too
🍵 Builder's tea
🥄 Biscuit's in the tea, send more
📻 Shipping forecast live
🏏 Rain stops play at the sticks
🌊 Freezing sea in Devon
🍰 Two slices of Victoria sponge, great
🧣 I should be off now, one last time
💌 Right then! Slaps both knees`),

  tech: pack('Have you tried turning it off?', 'For the office and the IT crowd', `
🔛 One is on, zero is none
💾 Save it, then save it too
📶 Wi-Fi's free
🚫 Forbidden, you four
🙌 High five, the site's alive
🐛 One more bug to fix
🪟 Skipped to Windows Seven
🧠 Eight bits in a byte, mate
⏰ Five nines? We'll take one nine
🤖 Two, in binary
⬆️ Upgraded to eleven
🔑 Password too short, use a dozen
🏢 The missing thirteenth floor
📅 Sprint's over in fourteen
☕ Fifteen minute stand-up, still going
🎨 Hexadecimal's full tricks
👶 Junior dev is seventeen
🔞 Terms accepted, never seen
🖥️ Stand-up at nineteen
👁️ Twenty-twenty vision
📁 Final version twenty-one
📂 Final final version two
🔐 Your password's one two three
🕓 On call for all twenty-four
📧 Reply all, look alive
🔤 Twenty-six letters, still can't name it
☁️ Cloud nine? It's down, try seven
🌕 Deployed on a full moon, great
🗓️ Leap day bug, right on time
⏲️ Session expired in thirty
📆 It worked until the thirty-first
🧮 Thirty-two bits, that'll do
🌳 A binary search tree
📏 Rule thirty-four, ask no more
📞 You're on mute, Clive
🔣 Uppercase, symbol, three dozen mix
👨‍💻 Thirteen thirty-seven, leet heaven
⏳ Progress bar says wait
📉 It's not the network. It's fine
🚷 Error forty-something, not found
🔄 Refresh and run
🌌 The answer to everything
🖨️ PC load letter, whatever that may be
🗄️ Nobody knows what's on this drawer
🔋 Battery's half alive
🍝 Spaghetti code tricks
🛠️ Forty-seven tabs, browser heaven
🎧 Your call is in a queue, please wait
📝 Forty-nine unread, all mine
💥 Fifty percent off, fifty percent works
👽 Area fifty-one
🃏 Full deck, fifty-two
🌐 It's always DNS, port fifty-three
🚢 Friday deploy, out the door
🚗 Speed limit fifty-five
📠 Fifty-six K modem tricks
🧪 Fifty-seven tests, one passes, heaven
💤 Compiling, please wait
⌛ One minute to midnight, fifty-nine
🎮 Sixty frames, silky
🐇 Down the rabbit hole we run
🦆 Explain it to the rubber duck, do
🙈 Works for me
🕹️ Nintendo sixty-four
🅰️ Capital A in ASCII, live
⌨️ Clickety-clack mechanical clicks
🚀 Shipped it to heaven
🐧 Penguin of your fate
😏 Nice
💽 Floppy disks from the seventies
🗃️ Backup? What backup? We're done
📏 Seventy-two dots, looks good to you
🤓 Sheldon's best number, seventy-three
📚 Read the manual once more
🥧 Raspberry Pi, still alive
🎺 Error seventy-six, trombone fix
🌠 Voyager's still going, seventy-seven
📼 Betamax had to wait
🧑‍🏫 Expert beginner, doing fine
🕸️ Port eighty, HTTP lady
⚙️ Have you tried off, then on?
💿 Compact disc, eighty-two
🖱️ Internet's birthday, eighty-three
👁️‍🗨️ Big Brother's eighty-four
🛹 Back to the Future drive
🖲️ Eight-six it, nothing left to fix
🖼️ Is it a jif or a gif? Eighty-seven
⚡ Eighty-eight miles an hour, Great Scott
🕷️ World Wide Web, eighty-nine
🔌 Turn it off and on again`),

  animals: pack('Silly safari', 'Daft animals, safe for little ones', `
🐻 One bear having fun
🐄 Two cows going moo
🐝 Buzzy bumblebee
🦁 Four lions, hear them roar
🐝 Five bees in a hive
🐥 Six fluffy chicks
🐕 Good dogs go to heaven
🐙 Octopus legs, count all eight
🐱 A cat with lives, all nine
🐔 Big fat hen
🦩 Flamingo legs, eleven
🥚 Hens have laid a dozen
🐈‍⬛ Black cat crossing, yikes
🦔 Hedgehog hug, ouch, fourteen
🐸 A frog who's gone all green
🦍 Gorilla on a trampoline
🐝 Bumblebee, the dancing queen
🦛 Hungriest hippo you've ever seen
🦓 Zebra, stripiest ever seen
🐛 Caterpillar's twenty wellies
🦥 Sloth who's nearly begun
🦆 Two ducks, quack quack
🐒 A monkey up a tree
🐗 Warthog at the door
🐧 Penguin's belly dive
🦊 Fox full of tricks
🦉 Owl who's up past eleven
🐌 Snail says sorry I'm late
🦄 Unicorn looking fine
🐷 Piggy, ever so dirty
🐆 Cheetah on the run
🦘 Kangaroo lost a shoe
🐘 Elephant stuck in a tree
🦖 T. rex wants some more
🐍 Snake doing the jive
🐐 Goat who's eaten the bricks
🕊️ Dove from up in heaven
🦈 Shark who cleaned his plate
🐡 Pufferfish says I'm fine
🐵 Monkeys being naughty
🐹 Hamster in a bun
🐼 Panda on the loo
🦟 Flea upon my knee
🐻‍❄️ Polar bear's enormous snore
🐬 Dolphin's perfect dive
🐶 Puppy who only licks
🐨 Koala napping till eleven
🐢 Tortoise, worth the wait
🦎 Lizard in the bright sunshine
🐿️ Squirrel being thrifty
🦆 Duck stuck in a bun
🐑 Sheep who said moo
🐋 Whale who came for tea
🐊 Crocodile behind the door
🐜 Ants, fifty thousand and five
🐓 Rooster on some drumsticks
🐦 Seagull stole my chips in Devon
🦒 Giraffe can't fit through the gate
🐺 Wolf who likes to whine
🦂 Scorpion, a little bit nippy
🐎 Horse who thinks he's won
🐃 Yak in need of a shampoo
🐁 Mouse who ate the brie
🦞 Lobster dancing on the shore
🐞 Ladybird learning to drive
🦗 Cricket hitting sixes
🦋 Butterfly in flower heaven
🦭 Seal who clapped, that's great
🦨 Skunk who smells divine
🦣 Mammoth, older than Granny
🐂 Bull who weighs a ton
🦚 Peacock showing off to you
🐪 Camel at the sea
🦬 Buffalo in a department store
🐟 Fish that learned to drive
🐀 Rat who's good at magic tricks
🦢 Swans in rows of seven
🦀 Crab who's walking straight, mate
🐖 Pig who's dressed up fine
🐘 Elephant, ever so weighty
🐇 Bunny on the run
🦤 Dodo who's lost the way through
🦧 Orangutan, orange as can be
🐾 Muddy paws all over the floor
🦇 Bat with a night-time drive
🐈 Kittens up to tricks
🦃 Turkey hiding until Boxing Day
🐳 Two whales on a dinner date
🐩 Poodle at the finish line
🐲 Dragon at the very tippy top`),
  christmas: pack('Christmas crackers', 'Santa, sprouts and socks again', `
🍐 A partridge in a pear tree
🕊️ Two turtle doves
🐔 Three French hens
🐦 Four calling birds
💍 Five gold rings
🪿 Six geese a-laying
🦢 Seven swans a-swimming
🥛 Eight maids a-milking
💃 Nine ladies dancing
🤸 Ten lords a-leaping
🎶 Eleven pipers piping
🥁 Twelve drummers drumming
🧦 Unlucky for some: socks again
🌲 The tree is evergreen
🧶 Best jumper you've ever seen
👑 Sugar plum queen
✨ Tinsel with a sparkly sheen
🍷 Old enough for mulled wine
🍽️ Turkey plate licked clean
🧦 Stockings aplenty
🎉 Christmas cracker fun
🦆 Two little ducks in Santa hats
🎁 Presents under the tree
🌙 Christmas Eve, one sleep more
🎄 Christmas Day!
🥊 Boxing Day
🥪 Leftovers from heaven
🍪 Leave out Santa's plate
🍷 A glass of mulled wine
❄️ Snowball fight, getting dirty
🎆 New Year's Eve
🥾 Buckle my snow boot
🌲 All the threes, Christmas trees
🎤 Carol singers at the door
🦌 Watch the reindeer dive
🍬 Candy cane sticks
🐑 Shepherds look to heaven
⏰ Santa's running late
🔮 Make the baubles shine
📜 Naughty list, naughty forty
🎁 Go on, open just one
🎅 Ho ho ho to you
🎀 Wrapping on one knee
👖 Santa's droopy drawers
🥳 The party's come alive
🧝 Up to elfish tricks
🌨️ Snowing down in Devon
🍛 Pile up another plate
🍗 Christmas dinner, time to dine
🥧 Half a century of mince pies
☀️ Snowman melting in the sun
📅 Weeks until the next one
🧱 Stuck in the chimney
🌲 Pine needles on the floor
🧝 All the fives, elf high fives
🍫 Selection box picks
🛏️ Tucked in bed by eleven
✋ Make Santa wait
🧭 North Pole line
🥬 Five dozen sprouts
🦌 Reindeer on the run
🎅 Tickety-boo, Santa's due
🪶 Tickle the elf, tickle me
🙏 Please Santa, just one more
👀 Wide awake by five
🎅 Clickety-click, here's St Nick
🧝 Elves in seventh heaven
🎉 Pull a cracker with a mate
💡 Fairy lights all in a line
⛄ Three score and ten snowmen
🥁 Bang on the toy drum
👟 Snow inside your shoe
👼 Angel on the tree
🧸 Queue at the toy store
🛷 Sleigh all set to drive
🖍️ Glitter and glue sticks
🍭 Two candy canes
🦌 Reindeer at the gate
🎤 Sing it one more time
🍮 Weighty eighty, more pud
⛄ Snowman with a walking stick
🎿 Straight on through the snow
🥪 Turkey sandwiches for tea
😴 Grandad starts to snore
🎅 Santa's about to arrive
⛄ Snowman's arms, two sticks
🔔 Sleigh bells up in heaven
⛄ Two fat snowmen
🕛 Hear the midnight chime
⭐ Top of the tree!
`),
};

export const THEMES = {
  seaside: 'End of the pier',
  velvet: 'Velvet theatre',
  disco: 'Disco fever',
  arcade: 'Retro arcade',
  christmas: 'Christmas do',
  clear: 'Big and clear',
};

export const VOICES = { auto: 'TV, or here if none', here: 'Always this device', off: 'Nowhere, I will do it' };

export const AUTO_SECONDS = [0, 5, 8, 12, 20];

export const callFor = (packId, n) => (PACKS[packId] || PACKS.classic).calls[n - 1];
// `own` is somebody's own set of calls. Numbers they left out use the ready-made one.
export const callOf = (s, n) => (s.own && s.own.calls[n]) || callFor(s.pack, n);
// What gets said: "Two little ducks. 2 and 2, 22!"
export function spoken(s, n) {
  const text = callOf(s, n).text;
  return text + (/[.!?]$/.test(text) ? ' ' : '. ') + spokenNumber(s, n);
}
export function spokenNumber(s, n) {
  const letter = letterFor(s.balls, n);
  const how = n < 10 ? 'On its own, number ' : n % 10 ? Math.floor(n / 10) + ' and ' + (n % 10) + ', ' : 'Blind ';
  return (letter ? letter + '. ' : '') + how + n + '!';
}
export const letterFor = (balls, n) => (balls === 75 ? 'BINGO'[Math.floor((n - 1) / 15)] : '');
