import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Slider from "react-slick";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";
import "slick-carousel/slick/slick.css";
import { serverUrl } from "../../config";
import api from "../api/axiosInstance";

const Banner = () => {
    const navigate = useNavigate();
    const sliderRef = useRef(null);
    const [dotActive, setDocActive] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [banners, setBanners] = useState([]);

    const fetchBanners = async () => {
        try {
            const response = await api.get(`${serverUrl}/api/banner`);
            const data = response.data;

            if (data.success) {
                const activeBanners = (data.banners || []).filter((b) => b.isActive);
                if (activeBanners.length > 0) {
                    setBanners(activeBanners);
                }
            }
        } catch (error) {
            console.error("Error fetching banners:", error);
        }
    };

    useEffect(() => {
        fetchBanners();
    }, []);

    const hasMultiple = banners.length > 1;

    const settings = {
        dots: hasMultiple,
        infinite: hasMultiple,
        autoplay: hasMultiple,
        autoplaySpeed: 4000,
        slidesToShow: 1,
        slidesToScroll: 1,
        arrows: false,
        fade: true,
        adaptiveHeight: true,
        cssEase: "linear",
        beforeChange: (prev, next) => {
            setDocActive(next);
        },
        appendDots: (dots) => (
            <div
                className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-20"
                onClick={(e) => e.stopPropagation()}
            >
                <ul className="flex items-center gap-3">{dots}</ul>
            </div>
        ),
        customPaging: (i) => (
            <div
                className={`cursor-pointer transition-all duration-300 ${
                    i === dotActive
                        ? "w-8 h-2 bg-white rounded-full shadow"
                        : "w-2 h-2 bg-white/60 rounded-full hover:bg-white/90"
                }`}
            />
        ),
        responsive: [
            {
                breakpoint: 768,
                settings: {
                    fade: false,
                    appendDots: (dots) => (
                        <div
                            className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-20"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <ul className="flex items-center gap-2">{dots}</ul>
                        </div>
                    ),
                    customPaging: (i) => (
                        <div
                            className={`cursor-pointer transition-all duration-300 ${
                                i === dotActive
                                    ? "w-6 h-1.5 bg-white rounded-full shadow"
                                    : "w-1.5 h-1.5 bg-white/60 rounded-full hover:bg-white/90"
                            }`}
                        />
                    ),
                },
            },
        ],
    };

    if (!banners.length) {
        return (
            <div className="w-full h-[60vh] flex items-center justify-center bg-gray-100 text-gray-500">
                No banners available
            </div>
        );
    }

    return (
        <div
            className="w-full relative overflow-hidden group bg-gray-900"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <Slider ref={sliderRef} {...settings}>
                {banners.map((item, index) => (
                    <div key={item._id || index} className="relative w-full">
                        <img
                            src={item.image}
                            alt={item.title || `Banner ${index + 1}`}
                            onClick={() => navigate("/shop")}
                            className="block w-full h-auto max-h-[700px] object-contain cursor-pointer"
                        />
                    </div>
                ))}
            </Slider>

            {hasMultiple && (
                <>
                    <div
                        className={`absolute inset-y-0 left-0 flex items-center z-20 transition-opacity duration-300 ${
                            isHovered ? "opacity-100" : "opacity-0"
                        }`}
                    >
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                sliderRef.current?.slickPrev();
                            }}
                            className="ml-4 p-3 bg-black/50 backdrop-blur-sm text-white hover:bg-black/80 transition-all duration-200 rounded-full group shadow-lg"
                            aria-label="Previous slide"
                        >
                            <HiChevronLeft className="w-6 h-6 transition-transform duration-200 group-hover:scale-110" />
                        </button>
                    </div>

                    <div
                        className={`absolute inset-y-0 right-0 flex items-center z-20 transition-opacity duration-300 ${
                            isHovered ? "opacity-100" : "opacity-0"
                        }`}
                    >
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                sliderRef.current?.slickNext();
                            }}
                            className="mr-4 p-3 bg-black/50 backdrop-blur-sm text-white hover:bg-black/80 transition-all duration-200 rounded-full group shadow-lg"
                            aria-label="Next slide"
                        >
                            <HiChevronRight className="w-6 h-6 transition-transform duration-200 group-hover:scale-110" />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

export default Banner;
