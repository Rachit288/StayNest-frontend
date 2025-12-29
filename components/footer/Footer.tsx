import React from "react";
import Link from "next/link";
import { Instagram, Twitter, Linkedin } from "lucide-react";

type FooterVariant = "default" | "minimal";

interface FooterProps {
    variant?: FooterVariant;
}

/* =======================
   Helper Components
   ======================= */

interface FooterColumnProps {
    title: string;
    links: { label: string; href: string }[];
}

function FooterColumn({ title, links }: FooterColumnProps) {
    return (
        <div>
            <h4 className="text-goldAccent text-xs font-bold uppercase tracking-widest mb-6">
                {title}
            </h4>
            <ul className="space-y-4 text-sm text-gray-400">
                {links.map((link) => (
                    <li key={link.label}>
                        <Link
                            href={link.href}
                            className="hover:text-white transition-colors"
                        >
                            {link.label}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

interface SocialIconProps {
    Icon: React.ElementType;
    href: string;
}

function SocialIcon({ Icon, href }: SocialIconProps) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 border border-white/20 rounded-full flex items-center justify-center
                 hover:bg-goldAccent hover:text-deepNavy hover:border-goldAccent
                 hover:-translate-y-0.5 transition-all"
        >
            <Icon className="w-4 h-4" />
        </a>
    );
}


export default function Footer({ variant = "default" }: FooterProps) {
    const isMinimal = variant === 'minimal';
    return (
        <footer className={`bg-deepNavy text-white border-t border-white/10 ${isMinimal ? 'py-8' : 'pt-16 pb-8'}`}>
            <div className="container mx-auto px-6 lg:px-12">
                {variant === "default" && (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-14">

                        {/* Brand */}
                        <div>
                            <span className="font-serif text-2xl font-bold tracking-wider block mb-6">
                                StayNest<span className="text-goldAccent">.</span>
                            </span>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                Curating the world&apos;s finest homes and experiences for the modern traveler.
                                Experience luxury without limits.
                            </p>
                        </div>

                        {/* Company */}
                        <FooterColumn
                            title="Company"
                            links={[
                                { label: "About Us", href: "/about" },
                                { label: "Careers", href: "/careers" },
                                { label: "Press", href: "/press" },
                                { label: "Sustainability", href: "/sustainability" },
                            ]}
                        />

                        {/* Support */}
                        <FooterColumn
                            title="Support"
                            links={[
                                { label: "Help Center", href: "/help" },
                                { label: "Contact Us", href: "/contact" },
                                { label: "Privacy Policy", href: "/privacy" },
                                { label: "Terms of Service", href: "/terms" },
                            ]}
                        />

                        {/* Social */}
                        <div>
                            <h4 className="text-goldAccent text-xs font-bold uppercase tracking-widest mb-6">
                                Follow Us
                            </h4>
                            <div className="flex gap-4">
                                <SocialIcon Icon={Instagram} href="https://instagram.com" />
                                <SocialIcon Icon={Twitter} href="https://twitter.com" />
                                <SocialIcon Icon={Linkedin} href="https://linkedin.com" />
                            </div>
                        </div>
                    </div>
                )}
                <div className="border-t border-white/10 pt-6 flex flex-col md:flex-row justify-between items-center text-xs text-gray-500">
                    <p>
                        &copy; {new Date().getFullYear()} StayNest Inc. All rights reserved.
                    </p>
                    <div className="flex gap-6 mt-4 md:mt-0">
                        <span>Designed with elegance</span>
                    </div>

                </div>
            </div>
        </footer>
    );
}

