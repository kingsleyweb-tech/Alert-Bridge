/* Photo credits for images bundled in /public/images (Wikimedia Commons). */
export interface PhotoCredit { file: string; title: string; license: string; artist: string; source: string }

export const PHOTO_CREDITS: PhotoCredit[] = [
  {
    "file": "hero-firefighters.jpg",
    "title": "File:Firefighting exercise.jpg",
    "license": "Public domain",
    "artist": "Airman 1st Class Kathrine McDowell, U.S. Air Force",
    "source": "https://commons.wikimedia.org/wiki/File:Firefighting_exercise.jpg"
  },
  {
    "file": "ambulance-sagnarigu.jpg",
    "title": "File:Ambulance, Sagnarigu (P1100298).jpg",
    "license": "CC BY-SA 4.0",
    "artist": "Matti Blume",
    "source": "https://commons.wikimedia.org/wiki/File:Ambulance,_Sagnarigu_(P1100298).jpg"
  },
  {
    "file": "ambulance-clinic-ghana.jpg",
    "title": "File:Ambulance Clinic Ghana.jpg",
    "license": "CC BY-SA 4.0",
    "artist": "Minette Lontsie",
    "source": "https://commons.wikimedia.org/wiki/File:Ambulance_Clinic_Ghana.jpg"
  },
  {
    "file": "accra-skyline.jpg",
    "title": "File:Accra Skyline - Ghana.jpg",
    "license": "CC BY-SA 4.0",
    "artist": "Synth85",
    "source": "https://commons.wikimedia.org/wiki/File:Accra_Skyline_-_Ghana.jpg"
  },
  {
    "file": "flood-rescue.jpg",
    "title": "File:Coast Guard rescue boat in 2016 Baton Rouge Louisiana flood.jpg",
    "license": "Public domain",
    "artist": "U.S. Department of Defense Current Photos — Petty Officer 3rd Class Brandon Giles/U.S. Coast Guard District 8",
    "source": "https://commons.wikimedia.org/wiki/File:Coast_Guard_rescue_boat_in_2016_Baton_Rouge_Louisiana_flood.jpg"
  },
  {
    "file": "rescue-workers.jpg",
    "title": "File:Rescue workers near the semi-collapsed ten-story Uranus Building on Xuanyuan Road after the 2024 Hualien earthquake.jpg",
    "license": "CC BY 2.0",
    "artist": "總統府 / Official Photo by Shufu Liu / Office of the President — Perspective correction made by Basile Morin from the original version.",
    "source": "https://commons.wikimedia.org/wiki/File:Rescue_workers_near_the_semi-collapsed_ten-story_Uranus_Building_on_Xuanyuan_Road_after_the_2024_Hualien_earthquake.jpg"
  }
];
