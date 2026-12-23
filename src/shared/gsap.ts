"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { CustomEase } from "gsap/CustomEase";
import { useGSAP } from "@gsap/react";

// Register all GSAP plugins once at module level (@gsap-react & @gsap-plugins)
gsap.registerPlugin(
  useGSAP,
  ScrollTrigger,
  SplitText,
  Flip,
  ScrollToPlugin,
  CustomEase
);

// Signature Kampung Budaya Polowijen easing curve ("Pahat & Tirta")
CustomEase.create("malangan", "0.22, 1, 0.36, 1");

gsap.defaults({
  duration: 0.75,
  ease: "malangan",
});

export {
  gsap,
  ScrollTrigger,
  SplitText,
  Flip,
  ScrollToPlugin,
  CustomEase,
  useGSAP,
};
