import React, { useState, useEffect } from 'react';
import PublicHeader from '../../components/layout/PublicHeader';
import Footer from '../../components/layout/Footer';
import RoomCard, { RoomCardData } from '../../components/common/RoomCard';
import PublicBookingModal from '../landing/PublicBookingModal';
import PublicGroupBookingModal from './PublicGroupBookingModal';
import { roomTypeApi } from '../../services/roomTypeApi';
import { bookingRequestApi } from '../../services/bookingRequestApi';
import { cancellationPolicyApi, CancellationPolicyItem } from '../../services/cancellationPolicyApi';
import SearchBar from '../landing/SearchBar';
import { useAppConfig, DEFAULT_HERO_IMAGE } from '../../context/AppConfigContext';
import { useToast } from '../../context/ToastContext';
import { 
  IoBedOutline, 
  IoCheckmarkCircleOutline
} from 'react-icons/io5';
import LoadingScreen from '../../components/common/LoadingScreen';
import { toLocalDateString } from '../../utils/formatDate';
import useSEO from '../../hooks/useSEO';

const RoomsPage: React.FC = () => {
  useSEO({
    title: 'Danh Sách Phòng & Giá Tốt Nhất',
    description: 'Danh sách các hạng phòng cao cấp tại Stay Away: Phòng Standard, Deluxe, Suite, VIP Family. Đặt phòng trực tuyến nhanh chóng với xác nhận tức thì và giá phòng ưu đãi.',
    keywords: 'phòng khách sạn, phòng deluxe, phòng suite, giá phòng khách sạn, stay away rooms, đặt phòng trực tuyến',
    canonical: 'https://stay.shyit.id.vn/rooms'
  });

  const { hotelSetting } = useAppConfig();
  const { warning: toastWarning } = useToast();
  const [rooms, setRooms] = useState<RoomCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkInDate, setCheckInDate] = useState<Date | null>(null);
  const [checkOutDate, setCheckOutDate] = useState<Date | null>(null);
  const [guestCapacity, setGuestCapacity] = useState<string>('ALL');
  const [selectedRoomToBook, setSelectedRoomToBook] = useState<RoomCardData | null>(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedRoomForGroup, setSelectedRoomForGroup] = useState<RoomCardData | null>(null);
  const [isGroupBookingModalOpen, setIsGroupBookingModalOpen] = useState(false);
  const [, setCancellationPolicies] = useState<CancellationPolicyItem[]>([]);
  const [defaultFreeCancelHours, setDefaultFreeCancelHours] = useState<number>(24);

  useEffect(() => {
    fetchRooms();
    fetchCancellationPolicy();
  }, []);

  const fetchCancellationPolicy = async () => {
    try {
      const data = await cancellationPolicyApi.getPublicPolicies();
      if (Array.isArray(data) && data.length > 0) {
        setCancellationPolicies(data);
        const general = data.find((p) => p.roomTypeId == null) || data[0];
        if (general && general.freeCancelHours != null) {
          setDefaultFreeCancelHours(general.freeCancelHours);
        }
      }
    } catch (err) {
      console.warn('Không thể tải chính sách hủy công khai:', err);
    }
  };

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const data = await roomTypeApi.getPublicRoomTypes();
      const mapped: RoomCardData[] = (data || []).map(room => {
        const displayPrice = room.currentPrice != null ? room.currentPrice : room.basePrice;
        const hasSpecialPrice = room.currentPrice != null && Number(room.currentPrice) !== Number(room.basePrice);
        return {
          id: room.id,
          name: room.name,
          maxCapacity: room.maxCapacity,
          amenitiesDescription: room.amenitiesDescription,
          basePrice: room.basePrice,
          currentPrice: room.currentPrice,
          price: new Intl.NumberFormat('vi-VN').format(displayPrice || 0) + ' ₫',
          originalPrice: hasSpecialPrice ? new Intl.NumberFormat('vi-VN').format(room.basePrice || 0) + ' ₫' : undefined,
          badge: hasSpecialPrice ? (room.priceSourceName || 'Giá ưu đãi') : undefined,
          imageUrls: room.imageUrls || [],
          totalPhysicalRooms: (room as any).totalRooms,
          availableRooms: (room as any).availableRoomsToday,
          isAvailable: (room as any).isAvailableToday,
          primaryButton: true
        };
      });
      setRooms(mapped);
    } catch (error) {
      console.error("Lỗi tải danh sách phòng:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (from: Date, to: Date) => {
    setCheckInDate(from);
    setCheckOutDate(to);
    setLoading(true);
    try {
      const fromStr = toLocalDateString(from);
      const toStr = toLocalDateString(to);
      const data = await bookingRequestApi.getPublicAvailability(fromStr, toStr);
      const mapped: RoomCardData[] = ((data as any[]) || []).map(room => {
        const displayPrice = room.currentPrice != null ? room.currentPrice : (room.pricePerNight != null ? room.pricePerNight : room.basePrice);
        const hasSpecialPrice = displayPrice != null && Number(displayPrice) !== Number(room.basePrice);
        return {
          id: room.roomTypeId || room.id,
          name: room.name,
          maxCapacity: room.maxCapacity,
          amenitiesDescription: room.amenitiesDescription,
          basePrice: room.basePrice,
          currentPrice: displayPrice,
          totalPrice: room.totalPrice,
          nights: room.nights,
          isAveragePrice: Boolean(room.isAveragePrice),
          price: new Intl.NumberFormat('vi-VN').format(displayPrice || 0) + ' ₫',
          originalPrice: hasSpecialPrice ? new Intl.NumberFormat('vi-VN').format(room.basePrice || 0) + ' ₫' : undefined,
          badge: hasSpecialPrice ? (room.priceSourceName || (room.isAveragePrice ? 'Giá trung bình' : 'Giá ngày áp dụng')) : undefined,
          imageUrls: room.imageUrls || [],
          totalPhysicalRooms: room.totalPhysicalRooms,
          availableRooms: room.availableRooms,
          isAvailable: room.isAvailable,
          primaryButton: true
        };
      });
      setRooms(mapped);
    } catch (error) {
      console.error("Lỗi kiểm tra phòng trống:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookNow = (room: RoomCardData) => {
    if (room.isAvailable === false || (room.availableRooms !== undefined && room.availableRooms <= 0)) {
      toastWarning("Rất tiếc, loại phòng này đã hết phòng trống cho khoảng thời gian này!");
      return;
    }
    if (!checkInDate || !checkOutDate) {
      toastWarning("Vui lòng chọn ngày Nhận phòng và Trả phòng trước khi đặt!");
      return;
    }
    setSelectedRoomToBook(room);
    setIsBookingModalOpen(true);
  };

  const handleGroupBook = (room: RoomCardData) => {
    if (room.isAvailable === false || (room.availableRooms !== undefined && room.availableRooms <= 0)) {
      toastWarning("Rất tiếc, loại phòng này đã hết phòng trống cho khoảng thời gian này!");
      return;
    }
    if (!checkInDate || !checkOutDate) {
      toastWarning("Vui lòng chọn ngày Nhận phòng và Trả phòng trước khi đặt đoàn.");
      return;
    }
    setSelectedRoomForGroup(room);
    setIsGroupBookingModalOpen(true);
  };

  const filteredRooms = rooms.filter(room => {
    if (guestCapacity === 'ALL') return true;
    if (guestCapacity === '1') return room.maxCapacity === 1;
    if (guestCapacity === '2') return room.maxCapacity === 2;
    if (guestCapacity === '4') return room.maxCapacity >= 3;
    return true;
  });

  return (
    <div className="bg-surface text-on-surface antialiased min-h-screen pt-16 flex flex-col">
      <PublicHeader />

      {/* Hero Section - Synchronized with Landing Page */}
      <section className="relative z-30 w-full h-[320px] flex flex-col items-center justify-center">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div 
            className="bg-cover bg-center w-full h-full bg-neutral-800 animate-hero-zoom" 
            style={{ backgroundImage: `url('${hotelSetting?.homeImage || DEFAULT_HERO_IMAGE}')` }}
          />
          <div className="absolute inset-0 bg-black/40" />
        </div>
        <div className="relative z-10 text-center px-4 max-w-container-max-width mx-auto mb-6 animate-fade-in-up">
          <h1 className="font-display-lg text-2xl sm:text-3xl md:text-display-lg text-white mb-2 drop-shadow-md leading-tight">
            Danh Sách Phòng & Bảng Giá{hotelSetting?.propertyName ? ` tại ${hotelSetting.propertyName}` : ''}
          </h1>
          <p className="text-xs sm:text-sm md:text-title-lg text-white/90 drop-shadow-md">
            Tìm kiếm để so sánh giá cả và lựa chọn không gian nghỉ dưỡng lý tưởng
          </p>
        </div>
        
        <div className="w-full flex justify-center animate-fade-in-up animate-delay-100">
          <SearchBar onSearch={handleSearch} />
        </div>
      </section>

      {/* Main Room Grid */}
      <main className="max-w-container-max-width mx-auto px-3 sm:px-6 md:px-margin-desktop mt-28 sm:mt-24 mb-16 pb-16 sm:pb-0 flex-1 w-full">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 sm:mb-8 pb-4 border-b border-border-grey">
          <div>
            <h2 className="text-xl sm:text-2xl md:text-headline-md text-on-surface font-bold">Lựa chọn phòng phù hợp ({filteredRooms.length} loại phòng)</h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1">Giá đã bao gồm thuế phí, nước suối chào đón và wifi miễn phí</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Capacity Filter Buttons */}
            <div className="flex bg-surface-container-low border border-border-grey rounded-lg p-1 gap-1 text-xs overflow-x-auto no-scrollbar w-full sm:w-auto">
              {[
                { id: 'ALL', label: 'Tất cả' },
                { id: '1', label: '1 khách' },
                { id: '2', label: '2 khách' },
                { id: '4', label: '3-4+ khách' },
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setGuestCapacity(f.id)}
                  className={`px-3 py-1.5 rounded transition-all font-medium ${guestCapacity === f.id ? 'bg-primary text-white font-bold shadow-xs' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-green-700 bg-green-50 px-3 py-1.5 rounded-full border border-green-200">
              <IoCheckmarkCircleOutline size={16} /> Miễn phí hủy trước {defaultFreeCancelHours}h
            </div>
          </div>
        </div>

        {loading ? (
          <LoadingScreen message="Đang tải thông tin bảng giá và phòng trống..." />
        ) : filteredRooms.length === 0 ? (
          <div className="text-center py-20 bg-surface-container-low rounded-2xl border border-border-grey">
            <IoBedOutline size={48} className="mx-auto text-on-surface-variant/40 mb-3" />
            <h3 className="text-lg font-bold text-on-surface">Không tìm thấy loại phòng phù hợp</h3>
            <p className="text-sm text-on-surface-variant mt-1">Vui lòng thử chọn khoảng ngày khác hoặc thay đổi bộ lọc sức chứa.</p>
            <button 
              onClick={fetchRooms}
              className="mt-4 px-5 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-primary-600 transition-colors cursor-pointer"
            >
              Xem tất cả loại phòng
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredRooms.map(room => (
              <RoomCard 
                key={room.id} 
                room={room} 
                onBookNow={() => handleBookNow(room)} 
                onGroupBook={() => handleGroupBook(room)}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />

      {/* Booking Modal */}
      <PublicBookingModal 
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        roomType={selectedRoomToBook}
        checkInDate={checkInDate ? new Date(checkInDate) : null}
        checkOutDate={checkOutDate ? new Date(checkOutDate) : null}
      />
      <PublicGroupBookingModal
        isOpen={isGroupBookingModalOpen}
        onClose={() => setIsGroupBookingModalOpen(false)}
        roomTypes={rooms}
        initialRoom={selectedRoomForGroup}
        checkInDate={checkInDate ? new Date(checkInDate) : null}
        checkOutDate={checkOutDate ? new Date(checkOutDate) : null}
      />
    </div>
  );
};

export default RoomsPage;
