import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import Container from "../components/Container";
import {
    FaPlus,
    FaEdit,
    FaTrash,
    FaImage,
    FaSearch,
    FaSync,
    FaToggleOn,
    FaToggleOff,
} from "react-icons/fa";
import { IoMdClose } from "react-icons/io";
import { serverUrl } from "../../config";
import api from "../api/axiosInstance";
import Pagination from "../components/Pagination";

const Banners = () => {
    const [banners, setBanners] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editingBanner, setEditingBanner] = useState(null);
    const [formData, setFormData] = useState({
        title: "",
        isActive: true,
        image: null,
    });
    const [imagePreview, setImagePreview] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    const fetchBanners = useCallback(async () => {
        try {
            setLoading(true);
            const response = await api.get(`${serverUrl}/api/banner/admin/all`);
            const data = response.data;

            if (data.success) {
                setBanners(data.banners);
            } else {
                toast.error(data.message || "Failed to fetch banners");
            }
        } catch (error) {
            console.error("Fetch banners error:", error);
            if (error.response && error.response.data) {
                toast.error(error.response.data.message);
            } else {
                toast.error("Failed to fetch banners");
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchBanners();
    }, [fetchBanners]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: name === "isActive" ? value === "true" : value,
        }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setFormData((prev) => ({
                ...prev,
                image: file,
            }));
            setImagePreview(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            toast.error("Please fill the Banner Name field");
            return;
        }

        if (!formData.image && !editingBanner) {
            toast.error("Banner image is required");
            return;
        }

        setSubmitting(true);

        try {
            const formDataToSend = new FormData();
            formDataToSend.append("title", formData.title.trim());
            formDataToSend.append("isActive", String(formData.isActive));
            if (formData.image) {
                formDataToSend.append("image", formData.image);
            }

            let response;
            if (editingBanner) {
                response = await api.put(
                    `${serverUrl}/api/banner/${editingBanner._id}`,
                    formDataToSend,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data",
                        },
                    },
                );
            } else {
                response = await api.post(`${serverUrl}/api/banner`, formDataToSend, {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                });
            }

            const result = response.data;

            if (result.success) {
                toast.success(
                    editingBanner
                        ? "Banner updated successfully"
                        : "Banner created successfully",
                );
                fetchBanners();
                closeModal();
            } else {
                toast.error(result.message || "Failed to save banner");
            }
        } catch (error) {
            console.error("Submit banner error:", error);
            if (error.response && error.response.data) {
                toast.error(error.response.data.message);
            } else {
                toast.error("Failed to save banner");
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleStatus = async (banner) => {
        try {
            const response = await api.put(`${serverUrl}/api/banner/${banner._id}`, {
                isActive: !banner.isActive,
            });

            const data = response.data;

            if (data.success) {
                toast.success(
                    banner.isActive ? "Banner set to inactive" : "Banner set to active",
                );
                fetchBanners();
            } else {
                toast.error(data.message || "Failed to update banner status");
            }
        } catch (error) {
            console.error("Toggle banner status error:", error);
            if (error.response && error.response.data) {
                toast.error(error.response.data.message);
            } else {
                toast.error("Failed to update banner status");
            }
        }
    };

    const handleDelete = async (bannerId) => {
        if (!window.confirm("Are you sure you want to delete this banner?")) {
            return;
        }

        try {
            const response = await api.delete(`${serverUrl}/api/banner/${bannerId}`);

            const data = response.data;

            if (data.success) {
                toast.success("Banner deleted successfully");
                fetchBanners();
            } else {
                toast.error(data.message || "Failed to delete banner");
            }
        } catch (error) {
            console.error("Delete banner error:", error);
            if (error.response && error.response.data) {
                toast.error(error.response.data.message);
            } else {
                toast.error("Failed to delete banner");
            }
        }
    };

    const openModal = (banner = null) => {
        if (banner) {
            setEditingBanner(banner);
            setFormData({
                title: banner.title,
                isActive: Boolean(banner.isActive),
                image: null,
            });
            setImagePreview(banner.image);
        } else {
            setEditingBanner(null);
            setFormData({
                title: "",
                isActive: true,
                image: null,
            });
            setImagePreview("");
        }
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingBanner(null);
        setFormData({
            title: "",
            isActive: true,
            image: null,
        });
        setImagePreview("");
    };

    const filteredBanners = banners.filter((banner) =>
        banner.title?.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    const paginatedBanners = filteredBanners.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage,
    );

    const statusBadge = (isActive) =>
        isActive ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                Active
            </span>
        ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                Inactive
            </span>
        );

    return (
        <Container>
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                            Banners
                        </h1>
                        <p className="text-gray-600 mt-1">Manage home page banners</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={fetchBanners}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                            title="Refresh Banners"
                        >
                            <FaSync className="w-4 h-4" />
                            Refresh
                        </button>
                        <button
                            onClick={() => openModal()}
                            className="flex items-center gap-2 bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
                        >
                            <FaPlus />
                            Add Banner
                        </button>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                        <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search banners..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                        />
                    </div>
                </div>

                {loading ? (
                    <>
                        <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b border-gray-200">
                                        <tr>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Image
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Banner Name
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {[...Array(8)].map((_, index) => (
                                            <tr key={index} className="animate-pulse">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="w-24 h-14 bg-gray-200 rounded-lg"></div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="h-4 bg-gray-200 rounded w-32"></div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="h-6 bg-gray-200 rounded w-16"></div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex gap-2 justify-end">
                                                        <div className="h-8 bg-gray-200 rounded w-16"></div>
                                                        <div className="h-8 bg-gray-200 rounded w-16"></div>
                                                        <div className="h-8 bg-gray-200 rounded w-16"></div>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {[...Array(6)].map((_, index) => (
                                <div
                                    key={index}
                                    className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden animate-pulse"
                                >
                                    <div className="w-full h-48 bg-gray-200"></div>
                                    <div className="p-4 space-y-3">
                                        <div className="h-4 bg-gray-200 rounded"></div>
                                        <div className="h-6 bg-gray-200 rounded w-16"></div>
                                        <div className="flex gap-2">
                                            <div className="h-8 bg-gray-200 rounded w-16"></div>
                                            <div className="h-8 bg-gray-200 rounded w-16"></div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                ) : filteredBanners.length === 0 ? (
                    <div className="text-center py-12">
                        <FaImage className="mx-auto text-6xl text-gray-300 mb-4" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">
                            {searchTerm ? "No banners found" : "No banners yet"}
                        </h3>
                        <p className="text-gray-500 mb-6">
                            {searchTerm
                                ? "Try adjusting your search terms"
                                : "Start by creating your first banner"}
                        </p>
                        {!searchTerm && (
                            <button
                                onClick={() => openModal()}
                                className="bg-black text-white px-6 py-3 rounded-lg hover:bg-gray-800 transition-colors"
                            >
                                Create Banner
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b border-gray-200">
                                        <tr>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Image
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Banner Name
                                            </th>
                                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Status
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {paginatedBanners.map((banner) => (
                                            <tr
                                                key={banner._id}
                                                className="hover:bg-gray-50 transition-colors"
                                            >
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <img
                                                        src={banner.image}
                                                        alt={banner.title}
                                                        className="w-24 h-14 object-cover rounded-lg border border-gray-200"
                                                    />
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {banner.title}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    {statusBadge(banner.isActive)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex gap-2 justify-end">
                                                        <button
                                                            onClick={() => openModal(banner)}
                                                            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors"
                                                        >
                                                            <FaEdit className="text-xs" />
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={() => handleToggleStatus(banner)}
                                                            className={`flex items-center gap-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
                                                                banner.isActive
                                                                    ? "bg-yellow-50 text-yellow-700 hover:bg-yellow-100"
                                                                    : "bg-green-50 text-green-700 hover:bg-green-100"
                                                            }`}
                                                            title={
                                                                banner.isActive
                                                                    ? "Set Inactive"
                                                                    : "Set Active"
                                                            }
                                                        >
                                                            {banner.isActive ? (
                                                                <FaToggleOn className="text-sm" />
                                                            ) : (
                                                                <FaToggleOff className="text-sm" />
                                                            )}
                                                            {banner.isActive
                                                                ? "Inactive"
                                                                : "Active"}
                                                        </button>
                                                        <button
                                                            onClick={() => handleDelete(banner._id)}
                                                            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded-md hover:bg-red-100 transition-colors"
                                                        >
                                                            <FaTrash className="text-xs" />
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-6">
                            {paginatedBanners.map((banner) => (
                                <div
                                    key={banner._id}
                                    className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                                >
                                    <div className="relative">
                                        <img
                                            src={banner.image}
                                            alt={banner.title}
                                            className="w-full h-48 object-cover"
                                        />
                                    </div>
                                    <div className="p-4 space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="font-semibold text-gray-900">
                                                {banner.title}
                                            </h3>
                                            {statusBadge(banner.isActive)}
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            <button
                                                onClick={() => openModal(banner)}
                                                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                                            >
                                                <FaEdit />
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleToggleStatus(banner)}
                                                className={`flex items-center gap-1 px-3 py-1.5 text-sm rounded transition-colors ${
                                                    banner.isActive
                                                        ? "bg-yellow-50 text-yellow-700 hover:bg-yellow-100"
                                                        : "bg-green-50 text-green-700 hover:bg-green-100"
                                                }`}
                                            >
                                                {banner.isActive ? (
                                                    <FaToggleOn />
                                                ) : (
                                                    <FaToggleOff />
                                                )}
                                                {banner.isActive ? "Inactive" : "Active"}
                                            </button>
                                            <button
                                                onClick={() => handleDelete(banner._id)}
                                                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors"
                                            >
                                                <FaTrash />
                                                Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <Pagination
                            currentPage={currentPage}
                            totalItems={filteredBanners.length}
                            itemsPerPage={itemsPerPage}
                            onPageChange={setCurrentPage}
                            onItemsPerPageChange={(newVal) => {
                                setItemsPerPage(newVal);
                                setCurrentPage(1);
                            }}
                        />
                    </>
                )}

                {showModal && (
                    <div
                        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
                        onClick={(e) => {
                            if (e.target === e.currentTarget) {
                                closeModal();
                            }
                        }}
                    >
                        <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
                            <div className="flex justify-between items-center p-6 border-b">
                                <h2 className="text-xl font-semibold">
                                    {editingBanner ? "Edit Banner" : "Add Banner"}
                                </h2>
                                <button
                                    onClick={closeModal}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <IoMdClose size={24} />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Banner Name *
                                    </label>
                                    <input
                                        type="text"
                                        name="title"
                                        value={formData.title}
                                        onChange={handleInputChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                                        placeholder="Enter banner name"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Banner Status *
                                    </label>
                                    <select
                                        name="isActive"
                                        value={String(formData.isActive)}
                                        onChange={handleInputChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                                    >
                                        <option value="true">Active</option>
                                        <option value="false">Inactive</option>
                                    </select>
                                    <span className="block text-sm text-gray-500 mt-1">
                                        Inactive banners will not appear on the home page
                                    </span>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Banner Image *
                                    </label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                    {imagePreview && (
                                        <div className="mt-3">
                                            <img
                                                src={imagePreview}
                                                alt="Preview"
                                                className="w-full h-40 object-cover rounded-lg border"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="flex gap-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="flex-1 px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
                                    >
                                        {submitting
                                            ? "Saving..."
                                            : editingBanner
                                              ? "Update"
                                              : "Create"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Container>
    );
};

export default Banners;
