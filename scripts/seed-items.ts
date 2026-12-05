// Sample campaigns CMP-101…118, copied from the approved design (docs/design/Main.dc.html).
// Each step is replayed through the real service, so audit rows, reviews and versions are genuine.
export type Step =
  | { hoursAgo: number; by: string; do: 'submit'; reviewer: string }
  | { hoursAgo: number; by: string; do: 'approve' | 'request_changes'; comment: string }
  | { hoursAgo: number; by: string; do: 'resubmit' | 'publish' }
  | { hoursAgo: number; by: string; do: 'edit'; fields: { title?: string } };

export type SeedItem = {
  title: string;
  description: string;
  assetUrl: string;
  author: string;
  createdHoursAgo: number;
  steps: Step[];
};

const submit = (hoursAgo: number, by: string, reviewer: string): Step => ({
  hoursAgo,
  by,
  do: 'submit',
  reviewer,
});
const approve = (hoursAgo: number, by: string, comment = ''): Step => ({
  hoursAgo,
  by,
  do: 'approve',
  comment,
});
const changes = (hoursAgo: number, by: string, comment: string): Step => ({
  hoursAgo,
  by,
  do: 'request_changes',
  comment,
});
const resubmit = (hoursAgo: number, by: string): Step => ({ hoursAgo, by, do: 'resubmit' });
const publish = (hoursAgo: number): Step => ({ hoursAgo, by: 'Marcus', do: 'publish' });

export const SEED_ITEMS: SeedItem[] = [
  {
    title: 'Summer Splash Banner',
    description:
      'Primary 1920x1080 hero for the summer sale landing page with poolside lifestyle shot and 30% off badge.',
    assetUrl: 'https://cdn.upview.io/summer-banner.png',
    author: 'Samira',
    createdHoursAgo: 52,
    steps: [
      { hoursAgo: 20, by: 'Samira', do: 'edit', fields: { title: 'Summer Splash Hero Banner' } },
    ],
  },
  {
    title: 'Back-to-School Email Header',
    description: '600px email header with the new campaign wordmark and a rotating product strip.',
    assetUrl: 'https://cdn.upview.io/btsch-email-header.jpg',
    author: 'Daniel',
    createdHoursAgo: 30,
    steps: [],
  },
  {
    title: 'Autumn Loyalty Rewards Video (15s)',
    description:
      'Vertical 9:16 teaser announcing double points weekends for Upview Rewards members.',
    assetUrl: 'https://cdn.upview.io/autumn-loyalty-15s.mp4',
    author: 'Samira',
    createdHoursAgo: 70,
    steps: [submit(6, 'Samira', 'Alex')],
  },
  {
    title: 'Black Friday Countdown Carousel',
    description:
      'Five-slide animated carousel with a live-feel countdown for paid social placements.',
    assetUrl: 'https://assets.upview.io/black-friday/countdown-carousel.gif',
    author: 'Daniel',
    createdHoursAgo: 120,
    steps: [
      submit(96, 'Daniel', 'Marcus'),
      changes(
        72,
        'Marcus',
        'Slide 3 CTA contrast is too low on mobile. Use the primary brand blue.',
      ),
      resubmit(3, 'Daniel'),
    ],
  },
  {
    title: 'Holiday Gift Guide Social Pack',
    description: 'Six square and story formats featuring the top gift picks under $50.',
    assetUrl: 'https://cdn.upview.io/holiday-gift-guide.png',
    author: 'Samira',
    createdHoursAgo: 90,
    steps: [
      submit(40, 'Samira', 'Alex'),
      changes(
        9,
        'Alex',
        'Story format crops the product name on small phones. Swap the slide 2 headline for the approved copy.',
      ),
    ],
  },
  {
    title: 'Product Launch Teaser Reel',
    description:
      '20-second teaser introducing the Upview Studio launch, cleared for all paid channels.',
    assetUrl: 'https://cdn.upview.io/studio-launch-teaser.mp4',
    author: 'Daniel',
    createdHoursAgo: 100,
    steps: [submit(48, 'Daniel', 'Alex'), approve(12, 'Priya', 'Pacing works for me.')],
  },
  {
    title: 'Winter Warmers Newsletter Banner',
    description: 'Wide banner for the December newsletter promoting seasonal bundles.',
    assetUrl: 'https://cdn.upview.io/winter-warmers-banner.jpg',
    author: 'Samira',
    createdHoursAgo: 200,
    steps: [
      submit(160, 'Samira', 'Marcus'),
      changes(150, 'Marcus', 'Hero copy runs past the safe area on tablets.'),
      resubmit(130, 'Samira'),
      approve(26, 'Marcus', 'Approved for the Thursday send.'),
    ],
  },
  {
    title: 'Brand Anthem Film, 30s Cut',
    description: 'Hero film for the autumn brand moment, subtitled in four languages.',
    assetUrl: 'https://cdn.upview.io/brand-anthem-30s.mov',
    author: 'Daniel',
    createdHoursAgo: 300,
    steps: [
      submit(250, 'Daniel', 'Alex'),
      approve(200, 'Alex', 'Approved after the colour grade revision.'),
      publish(100),
    ],
  },
  {
    title: 'Spring Lookbook Microsite Banner',
    description: 'Responsive banner set for the spring lookbook microsite in three breakpoints.',
    assetUrl: 'https://cdn.upview.io/spring-lookbook-banner.png',
    author: 'Samira',
    createdHoursAgo: 60,
    steps: [submit(14, 'Samira', 'Alex'), approve(5, 'Marcus', 'Brand side looks good.')],
  },
  {
    title: 'Creator Spotlight Reel (Instagram)',
    description: 'Six-clip reel featuring community creators using Upview Studio.',
    assetUrl: 'https://cdn.upview.io/creator-spotlight-reel.mp4',
    author: 'Samira',
    createdHoursAgo: 40,
    steps: [submit(2, 'Samira', 'Priya')],
  },
  {
    title: 'Referral Program Push Notification Art',
    description: 'Rich push artwork for the give $10, get $10 referral relaunch.',
    assetUrl: 'https://cdn.upview.io/referral-push-art.png',
    author: 'Samira',
    createdHoursAgo: 8,
    steps: [],
  },
  {
    title: 'Cyber Monday Retargeting Display Set',
    description: 'Six IAB display sizes for the Cyber Monday retargeting flight.',
    assetUrl: 'https://cdn.upview.io/cyber-monday-display-set.zip',
    author: 'Daniel',
    createdHoursAgo: 400,
    steps: [
      submit(380, 'Daniel', 'Priya'),
      approve(360, 'Priya', 'File weights are within the limit.'),
      publish(350),
    ],
  },
  {
    title: 'Gift Card Landing Hero',
    description: 'Landing page hero for the holiday gift card push.',
    assetUrl: 'https://cdn.upview.io/gift-card-hero.png',
    author: 'Daniel',
    createdHoursAgo: 80,
    steps: [
      submit(50, 'Daniel', 'Alex'),
      approve(30, 'Alex', 'Looks good.'),
      changes(10, 'Priya', 'Legal line is missing the expiry date.'),
    ],
  },
  {
    title: 'New Year Countdown Story',
    description: 'Instagram story sequence counting down to the new year sale.',
    assetUrl: 'https://cdn.upview.io/ny-countdown-story.mp4',
    author: 'Samira',
    createdHoursAgo: 36,
    steps: [submit(20, 'Samira', 'Alex'), approve(4, 'Alex', 'Approved.')],
  },
  {
    title: 'Easter Egg Hunt Banner',
    description: 'Homepage banner for the spring egg hunt promotion.',
    assetUrl: 'https://cdn.upview.io/egg-hunt-banner.png',
    author: 'Samira',
    createdHoursAgo: 9000,
    steps: [submit(8900, 'Samira', 'Alex'), approve(8800, 'Alex', 'Approved.'), publish(8700)],
  },
  {
    title: "Mother's Day Email Hero",
    description: "Email hero for the Mother's Day gift edit.",
    assetUrl: 'https://cdn.upview.io/mothers-day-hero.jpg',
    author: 'Daniel',
    createdHoursAgo: 12000,
    steps: [submit(11900, 'Daniel', 'Priya'), approve(11800, 'Priya', 'Approved.'), publish(11700)],
  },
  {
    title: 'Summer Sale Countdown Story',
    description: 'Story frames counting down to the summer sale.',
    assetUrl: 'https://cdn.upview.io/summer-countdown.mp4',
    author: 'Samira',
    createdHoursAgo: 15000,
    steps: [submit(14900, 'Samira', 'Alex'), approve(14800, 'Alex', 'Approved.'), publish(14700)],
  },
  {
    title: 'Rewards Launch Display Set',
    description: 'Display ads announcing the Upview Rewards launch.',
    assetUrl: 'https://cdn.upview.io/rewards-launch-display.zip',
    author: 'Daniel',
    createdHoursAgo: 20000,
    steps: [submit(19900, 'Daniel', 'Alex'), approve(19800, 'Alex', 'Approved.'), publish(19700)],
  },
];
