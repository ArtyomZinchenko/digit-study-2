/*
config.js: settings
*/
window.CALIB_CONFIG = {
  // --- Design ------------------------------------------------------------
  DESIGN_VERSION: 'calib-1',
  N_BLOCKS: 6,
  TEST_RUN_BLOCKS: 1,
  MAX_ATTEMPTS: 3,
  MAX_PRACTICE_ROUNDS: 2,
  PRACTICE_MIN_ACCURACY: 80,        // percent
  BREAK_ACCURACY_WARNING: 85,       // percent; below this the break screen asks for more care

  // --- Breaks (s): Space ends a break only after BREAK_MIN_S; it ends by itself after the maximum
  BREAK_MIN_S: 5,
  BREAK_MAX_S: 60,
  LONG_BREAK_MAX_S: 120,
  LONG_BREAK_AFTER_BLOCK: 3,
  BREAK_SOON_S: 10,                 // countdown turns red, "gleich geht es weiter"

  // --- Timing (ms) ---------------------------------------------------------
  RESPONSE_DEADLINE: 2000,
  BLANK_DURATION: 300,
  ITI_MIN: 1000,
  ITI_MAX: 1500,
  FEEDBACK_DURATION: 1000,

  // --- Colours of the digit disc (0-255 RGB; equal sRGB luminance) ---
  COLOURS: {
    red: [255, 94, 90],
    green: [2, 173, 47],
    blue: [22, 155, 241],
    purple: [210, 100, 255],
  },
  BACKGROUND: [90, 90, 90],

  // --- Sizes, in % of the window height ------------------------------------------
  IMAGE_SIZE: 42,
  FRAME_WIDTH: 0,                   // no frame: the colour is on the disc
  DISC_RADIUS: 6.0,
  DIGIT_HEIGHT: 6.5,

  // --- Minimum window size ---------------------------------------------------
  MIN_WIDTH: 1000,
  MIN_HEIGHT: 600,

  // --- Data saving and credit (fill in before going live) -----------------------
  DATAPIPE_EXPERIMENT_ID: 'flBRC1YNsHpb',
  SONA_COMPLETION_URL: 'https://universitaettrier.sona-systems.com/webstudy_credit.aspx?experiment_id=2910&credit_token=d44bf8119dcd459ebcc221d529271628&survey_code=',
  TEST_KEY_HASH: '160515c92130be6360c73df2c787249b7106034e5459ba91e4455fd09cce9c06',

  CONTACT: 'zinchenko@uni-trier.de',
};
