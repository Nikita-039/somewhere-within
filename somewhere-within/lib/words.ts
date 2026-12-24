export const GREETINGS = {
  morning: ['Good morning, beautiful soul.', 'Good morning. Coffee first, everything else after.', 'A new morning. No rush.', 'Morning. How did you sleep?'],
  afternoon: ['Hello again. How’s life treating you today?', 'Good afternoon. Have you looked at the sky yet?', 'Hello, you. Halfway through already.', 'Welcome back. Take a breath.'],
  evening: ['Good evening. You can put the day down now.', 'Welcome back. Take a breath.', 'Hello again. How’s life treating you today?', 'Good evening. Tell me something small about today.'],
  night: ['Still awake? Me too.', 'You’re here. That’s enough for today.', 'It’s late. Nothing has to be solved tonight.', 'Hello, night owl.'],
};
export const REMINDERS = [
  'You don’t have to figure everything out today.',
  'Your timeline doesn’t have to look like anyone else’s.',
  'Rest is not something you need to earn.',
  'You can love people and still choose yourself.',
  'Not every day needs to become a productive day.',
  'Look how far you’ve come, even if you aren’t where you want to be yet.',
  'You are allowed to change your mind.',
  'Don’t forget to enjoy the life you’re working so hard to build.',
  'Your life is more than your career.',
  'You are allowed to take your time.',
  'You can appreciate people without forgetting yourself.',
  'Small moments deserve to be remembered.',
];
export const MOODS: Record<string, { name: string; colour: string; art: string }> = {
  happy: { name: 'Happy', colour: '#d9a441', art: '<circle cx="16" cy="16" r="5.5"/><path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.5 7.5l2.800 2.800M21.700 21.700l2.800 2.800M24.500 7.500l-2.800 2.800M10.300 21.700l-2.800 2.800"/>' },
  peaceful: { name: 'Peaceful', colour: '#8a9b74', art: '<path d="M7 25C6 13 13 7 26 7c0 13-7 19-16 16M7 26c3-7 7-10 12-13"/>' },
  excited: { name: 'Excited', colour: '#c9805f', art: '<path d="M16 5l2.600 8.400L27 16l-8.400 2.600L16 27l-2.600-8.400L5 16l8.400-2.600z"/>' },
  grateful: { name: 'Grateful', colour: '#c58b8b', art: '<path d="M16 25C4 17 8 7 16 13c8-6 12 4 0 12z"/>' },
  tired: { name: 'Tired', colour: '#a08f7d', art: '<path d="M22 19A9 9 0 1 1 14 7a7 7 0 0 0 8 12zM22 6h5l-5 6h5"/>' },
  anxious: { name: 'Anxious', colour: '#9a8a9c', art: '<path d="M5 12c3-5 5 5 8 0s5 5 8 0 4 3 6 0M5 20c3-5 5 5 8 0s5 5 8 0 4 3 6 0"/>' },
  overwhelmed: { name: 'Overwhelmed', colour: '#7d6a62', art: '<path d="M16 16c0-2 3-2 3 1s-6 4-7-1 5-9 10-5 3 13-5 14S4 20 6 12s9-9 13-7"/>' },
  sad: { name: 'Sad', colour: '#7f8f9b', art: '<path d="M10 18a5 5 0 0 1 0-10 7 7 0 0 1 13-1 5.500 5.500 0 0 1 0 11zM11 22l-1 4M17 22l-1 4M23 22l-1 4"/>' },
  confused: { name: 'Confused', colour: '#b39b78', art: '<path d="M10 22a5 5 0 0 1 0-10 7 7 0 0 1 13-1 5.500 5.500 0 0 1 0 11z"/>' },
  unmotivated: { name: 'Unmotivated', colour: '#ab9f93', art: '<path d="M7 12h15v7a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6zM22 14h2a3 3 0 0 1 0 6h-2"/>' },
};
export const moodName = (m: string) => MOODS[m]?.name ?? m;
export const moodColour = (m: string) => MOODS[m]?.colour ?? '#b99f86';

export const CATEGORIES: Record<string, { name: string; line: string; hint: string }> = {
  diary: { name: 'Dear Diary', line: 'Everyday thoughts and experiences', hint: 'So, today…' },
  dump: { name: 'Brain Dump', line: 'Unfiltered thoughts, rants and random ideas', hint: 'Say it badly. Say all of it.' },
  wins: { name: 'Little Wins', line: 'Achievements and things I’m proud of', hint: 'It counts, even if it’s tiny.' },
  gratitude: { name: 'Gratitude', line: 'Things that made me smile', hint: 'Something that made you smile…' },
  heavy: { name: 'Heavy Days', line: 'Things I need to get off my chest', hint: 'You can put it down here. You don’t have to explain it well.' },
  love: { name: 'Love & Relationships', line: 'Thoughts about people and connections', hint: 'Who’s on your mind?' },
  future: { name: 'Future Me', line: 'Notes to the person I’m becoming', hint: 'Dear future me…' },
  random: { name: 'Random Thoughts', line: 'Anything that doesn’t belong anywhere else', hint: 'Okay, but have you ever noticed…' },
};
export const PROMPTS = [
  'What happened, how did it feel, and why do you think it felt that way?', 'What’s something ridiculous that happened this week?',
  'Describe today by its smells, sounds and light.', 'What are you carrying that isn’t yours to carry?', 'What would you only say here?',
  'What did the sky look like?', 'Who made today softer?', 'What are you quietly proud of?', 'What’s annoying you? All of it. Go on.',
  'What do you know now that you didn’t know last year?', 'What’s a boundary you kept, or wish you had?', 'What do you want to remember about this exact week?',
];
export const RECIPIENTS = ['My future self', 'My past self', 'Me, on my next birthday', 'Me, one year from today', 'Me, during a difficult time'];
export const ALBUMS = ['Little Moments', 'Coffee & Conversations', 'Skies I Couldn’t Ignore', 'People I Love', 'Places I’ve Been', 'Beautiful Random Things', 'Birthday Memories', 'Adventures', 'My Everyday Life'];
export const GOAL_KINDS: Record<string, { name: string; goals: string[] }> = {
  career: { name: 'Career', goals: ['Become a stronger full-stack developer', 'Improve Java and DSA', 'Learn and build with modern technologies', 'Improve backend development skills', 'Explore cloud computing and Azure', 'Build meaningful portfolio projects', 'Prepare for better job opportunities', 'Work towards a better salary and financial independence'] },
  growth: { name: 'Personal growth', goals: ['Become emotionally stronger', 'Learn to establish healthy boundaries', 'Become more confident', 'Stop comparing my timeline with others', 'Become more consistent', 'Spend more time doing things I enjoy'] },
  health: { name: 'Health and lifestyle', goals: ['Build a consistent exercise routine', 'Go for regular walks', 'Read more books', 'Improve sleep habits', 'Spend less time scrolling', 'Take better care of myself'] },
  money: { name: 'Financial', goals: ['Build an emergency fund', 'Save consistently', 'Purchase my first iPhone with my own earnings', 'Create a travel fund', 'Develop additional income streams'] },
  experiences: { name: 'Experiences', goals: ['Explore Rajasthan and Himachal Pradesh', 'Visit Kashmir and Ladakh', 'Try bungee jumping', 'Experience river rafting', 'Go paragliding', 'Try jet skiing and ziplining', 'Explore new cities and cultures'] },
};
export const ROUTINES = ['Morning routine', 'Evening routine', 'Exercise', 'Reading', 'Learning and coding', 'Drinking enough water', 'Walking', 'Self-care', 'Journaling'];
export const CHECKLIST = ['Tickets', 'Hotel bookings', 'Identification documents', 'Clothes', 'Toiletries', 'Chargers', 'Essentials'];
export const FOLDERS = ['Random thoughts', 'Things I want to buy', 'Future plans', 'Career ideas', 'Project ideas', 'Quotes', 'Places I want to visit', 'Things I don’t want to forget'];
export const HAPPY_TYPES = ['Music', 'Photographs', 'Books', 'Places', 'Food', 'Activities', 'Anything else'];

export const COMFORT: Record<string, { name: string; notes: string[] }> = {
  behind: { name: 'When I feel behind in life', notes: [
    'Behind whom, exactly? You’re comparing your whole messy inside with somebody’s highlight reel. You’re on a road nobody else has walked.',
    'Some things take the time they take. A slow year can hold a lot that nobody else sees.',
    'The you of three years ago would have a lot of questions about how you managed all this.'] },
  lonely: { name: 'When I feel lonely', notes: [
    'Lonely is a hard one, and it doesn’t mean something is wrong with you. It usually means you know what real closeness feels like.',
    'Is there one person you could send a silly photo to? No big conversation needed. Just a small hello.',
    'You can make tonight a little kinder: a warm drink, a familiar book, a lamp instead of the big light.'] },
  doubt: { name: 'When I doubt myself', notes: [
    'Doubt tends to show up when you’re doing something you care about. It’s allowed to come along. It doesn’t get to drive.',
    'Everything you’re good at now was once something you were confused by.',
    'You don’t need to feel ready. You’ve started plenty of things unready, and learned on the way.'] },
  unappreciated: { name: 'When I feel unappreciated', notes: [
    'You noticed what it cost you, even if they didn’t. That effort was real whether or not anyone clapped.',
    'It’s fair to want a thank you. Wanting to be seen isn’t being needy.',
    'If you’re always the one holding things together, you’re allowed to put one of them down.'] },
  overwhelmed: { name: 'When I am overwhelmed', notes: [
    'You don’t have to hold all of it at once. What’s the next small thing? Only that one.',
    'Drop your shoulders. Unclench your jaw. Breathe out for longer than you breathed in. The list will still be there in five minutes.',
    'Some of this can be late. Some can be done badly. Some can quietly not be done at all.'] },
  missing: { name: 'When I miss someone', notes: [
    'Missing someone is what love does when it has nowhere to go for a while. You don’t have to hurry it along.',
    'You could write down one small thing about them you don’t want to forget: the way they laughed, or what they always ordered.',
    'You can miss someone and still know why things are the way they are. Both can be true.'] },
  quitting: { name: 'When I feel like giving up on my goals', notes: [
    'You can pause without quitting. Goals keep. They’ll be here when you’ve slept.',
    'Is it the goal you’re tired of, or the pace? One of those is much easier to change.',
    'And if you truly don’t want it any more, letting go is a decision too, not a failure.'] },
  celebrate: { name: 'When I accomplish something', notes: [
    'Wait. Before you move on to the next thing, stay here for a minute. You did this.',
    'Tell someone. Or buy yourself the good coffee. It deserves a small ceremony.',
    'Write down how today feels. You’ll want to read it on a harder day.'] },
  worth: { name: 'When I need to remember my worth', notes: [
    'You were worth knowing before you achieved any of it, and you will be on the days you achieve nothing.',
    'Your value doesn’t go down because someone failed to notice it.',
    'Think of how you speak about the people you love. You’re allowed to be spoken about that way too, including by you.'] },
  excited: { name: 'When I need a little excitement about life', notes: [
    'There are cities you haven’t seen, books you’ll stay up too late for, and at least one coffee that will ruin all other coffees.',
    'Somewhere ahead there’s a day you’ll call one of the best of your life, and it hasn’t happened yet.',
    'Go outside and find the best thing in the sky right now. Report back in the journal.'] },
};
export const MONTHLY = { happy: 'What made me happy?', difficult: 'What was difficult?', learned: 'What did I learn?', proud: 'What am I proud of?', next: 'What do I want to do differently next month?' };
export const YEARLY = { learned: 'What I learned this year', leave: 'What I want to leave behind', carry: 'What I want to carry forward', grateful: 'What I am grateful for', letter: 'A letter to next year’s self' };
