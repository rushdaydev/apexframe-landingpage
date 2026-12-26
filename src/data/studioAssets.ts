import hondaEpisodeImg from "@/assets/images/v4_001_thumbnail_from_frame_1798238575404_7f8f25d7.jpg";
import coffeeDecoyImg from "@/assets/images/sample_coffee_decoy_trap_1798263349455.jpg";
import airportRunwayImg from "@/assets/images/sample_airport_runway_numbers_1798263349325.jpg";

import type { StudioImageKey } from "@/data/studioContent";

export const STUDIO_IMAGES: Record<StudioImageKey, string> = {
  showreel: hondaEpisodeImg,
  honda: hondaEpisodeImg,
  coffee: coffeeDecoyImg,
  airport: airportRunwayImg,
};
