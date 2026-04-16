# TableMate - Table Reservation Platform Specification

## 1. Project Overview

**Project Name:** TableMate  
**Project Type:** Full-stack Web Application  
**Core Functionality:** A restaurant table reservation platform with three user roles (Customer, Hotel Representative, Admin) supporting restaurant discovery, table booking, and management.  
**Target Users:** Restaurant customers looking to book tables, Restaurant owners/reps managing reservations, Platform administrators.

---

## 2. Tech Stack

### Decision: T3 Stack (Next.js + tRPC + Prisma + Tailwind CSS)

**Rationale:**
- Full-stack TypeScript for type safety across entire application
- Next.js 14 (App Router) for SSR, routing, and API endpoints
- tRPC for end-to-end type-safe API calls
- Prisma with SQLite for database (easy to switch to PostgreSQL later)
- NextAuth.js for authentication (email/password + Google OAuth)
- TanStack Query (via tRPC) for state management
- React Hook Form + Zod for form handling
- Shadcn/ui + Radix UI for accessible components
- Recharts for analytics charts
- Leaflet for interactive maps
- React DnD for drag-and-drop functionality
- Nodemailer for email notifications
- Zustand for client-side state

---

## 3. Database Schema

### Users
```
- id: String (cuid)
- email: String (unique)
- passwordHash: String (nullable)
- fullName: String
- role: Enum (CUSTOMER, HOTEL_REP, ADMIN)
- avatar: String (nullable)
- isActive: Boolean (default: true)
- createdAt: DateTime
- updatedAt: DateTime
```

### Restaurants
```
- id: String (cuid)
- ownerId: String (user id)
- name: String
- description: String
- address: String
- city: String
- postcode: String
- latitude: Float
- longitude: Float
- phone: String
- email: String
- website: String (nullable)
- priceRange: Enum (LOW, MEDIUM, HIGH)
- cuisineTags: String[] (stored as JSON)
- occasionTags: String[] (stored as JSON)
- coverImage: String (nullable)
- isVerified: Boolean (default: false)
- isActive: Boolean (default: true)
- averageRating: Float (default: 0)
- createdAt: DateTime
- updatedAt: DateTime
```

### RestaurantImages
```
- id: String (cuid)
- restaurantId: String
- imageUrl: String
- displayOrder: Int
- createdAt: DateTime
```

### TableMaps
```
- id: String (cuid)
- restaurantId: String
- mapImageUrl: String
- uploadedAt: DateTime
```

### Tables
```
- id: String (cuid)
- restaurantId: String
- tableNumber: String
- capacity: Int
- positionX: Float
- positionY: Float
- isAvailable: Boolean (default: true)
- createdAt: DateTime
```

### MenuCategories
```
- id: String (cuid)
- restaurantId: String
- name: String
- displayOrder: Int
- createdAt: DateTime
```

### MenuItems
```
- id: String (cuid)
- categoryId: String
- restaurantId: String
- name: String
- description: String (nullable)
- price: Float
- imageUrl: String (nullable)
- allergens: String[] (stored as JSON)
- isAvailable: Boolean (default: true)
- createdAt: DateTime
- updatedAt: DateTime
```

### Bookings
```
- id: String (cuid)
- customerId: String
- restaurantId: String
- tableId: String
- bookingDate: Date
- bookingTime: String
- guestCount: Int
- specialRequests: String (nullable)
- allergensDeclared: String[] (stored as JSON)
- status: Enum (PENDING, CONFIRMED, REJECTED, CANCELLED, COMPLETED)
- createdAt: DateTime
- updatedAt: DateTime
```

### Reviews
```
- id: String (cuid)
- customerId: String
- restaurantId: String
- rating: Int (1-5)
- comment: String (nullable)
- createdAt: DateTime
```

### Notifications
```
- id: String (cuid)
- userId: String
- title: String
- body: String
- isRead: Boolean (default: false)
- createdAt: DateTime
```

---

## 4. UI/UX Design System

### Color Palette
- **Primary:** `#E85D04` (Burnt Orange - appetizing, warm)
- **Primary Dark:** `#DC2F02`
- **Primary Light:** `#F48C06`
- **Secondary:** `#264653` (Deep Teal - professional)
- **Accent:** `#2A9D8F` (Mint Green - fresh)
- **Background:** `#FEFAE0` (Warm Cream)
- **Surface:** `#FFFFFF`
- **Text Primary:** `#1A1A1A`
- **Text Secondary:** `#6B7280`
- **Success:** `#10B981`
- **Warning:** `#F59E0B`
- **Error:** `#EF4444`

### Typography
- **Headings:** "Playfair Display" (serif, elegant)
- **Body:** "DM Sans" (clean, modern)
- **Monospace:** "JetBrains Mono" (for codes/references)

### Font Sizes
- H1: 48px / 56px line-height
- H2: 36px / 44px line-height
- H3: 28px / 36px line-height
- H4: 24px / 32px line-height
- Body: 16px / 24px line-height
- Small: 14px / 20px line-height
- Caption: 12px / 16px line-height

### Spacing System (8px base)
- xs: 4px
- sm: 8px
- md: 16px
- lg: 24px
- xl: 32px
- 2xl: 48px
- 3xl: 64px

### Border Radius
- sm: 4px
- md: 8px
- lg: 12px
- xl: 16px
- full: 9999px

### Shadows
- sm: `0 1px 2px rgba(0,0,0,0.05)`
- md: `0 4px 6px -1px rgba(0,0,0,0.1)`
- lg: `0 10px 15px -3px rgba(0,0,0,0.1)`
- xl: `0 20px 25px -5px rgba(0,0,0,0.1)`

### Responsive Breakpoints
- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

---

## 5. Pages & Routes

### Public Routes (Logged Out)
- `/` - Landing Page
- `/login` - Login Page
- `/register` - Registration Page
- `/register/rep` - Hotel Rep Registration
- `/forgot-password` - Password Reset
- `/restaurants/[id]` - Public Restaurant Profile

### Customer Routes (Logged In)
- `/home` - Home Dashboard
- `/explore` - Explore/Search Page
- `/explore/map` - Map View
- `/book/[restaurantId]` - Booking Flow
- `/book/[restaurantId]/confirmation/[bookingId]` - Booking Confirmation
- `/bookings` - My Bookings
- `/bookings/[id]` - Booking Detail
- `/favourites` - Saved Restaurants
- `/profile` - Profile Settings
- `/profile/edit` - Edit Profile

### Hotel Representative Routes
- `/rep/onboarding` - Pending Approval Page (if not verified)
- `/rep` - Dashboard
- `/rep/restaurant` - Restaurant Profile Editor
- `/rep/tables` - Table Manager
- `/rep/menu` - Menu Manager
- `/rep/bookings` - Bookings Manager
- `/rep/analytics` - Analytics Page
- `/rep/settings` - Account Settings

### Admin Routes
- `/admin` - Dashboard
- `/admin/verification` - Restaurant Verification Queue
- `/admin/users` - User Management
- `/admin/restaurants` - Restaurant Management
- `/admin/bookings` - Booking Overview

---

## 6. Components List

### Common Components
- `Button` - Primary, Secondary, Ghost, Destructive variants
- `Input` - Text, Email, Password with labels and errors
- `Textarea` - Multi-line text input
- `Select` - Dropdown selection
- `Checkbox` - Single and multi-select
- `RadioGroup` - Radio button groups
- `Card` - Content container with shadow
- `Badge` - Status badges
- `Avatar` - User/Restaurant images
- `Modal` - Dialog overlay
- `Drawer` - Side panel
- `Tabs` - Tab navigation
- `Toast` - Notification toasts
- `Skeleton` - Loading placeholders

### Feature Components
- `Navbar` - Main navigation
- `Footer` - Site footer
- `RestaurantCard` - Restaurant preview card
- `RestaurantGrid` - Grid of restaurant cards
- `MapView` - Leaflet map with markers
- `SearchBar` - Location/cuisine search
- `FilterPanel` - Search filters
- `BookingCard` - Booking summary card
- `MenuCategory` - Menu category section
- `MenuItem` - Individual menu item
- `AllergenChecklist` - 14 allergen checkboxes
- `TableSelector` - Interactive table map
- `TimeSlotPicker` - Available time slots
- `ReviewCard` - Single review display
- `StarRating` - Rating input/display
- `ImageGallery` - Photo gallery lightbox
- `TableGrid` - Drag-drop table editor

---

## 7. Functionality Specification

### Authentication
1. Email/Password Registration with role selection
2. Google OAuth login via NextAuth
3. JWT session management with 7-day expiry
4. Password reset via email token
5. Role-based route protection

### Customer Features
1. **Landing Page**
   - Hero with search bar (location/cuisine)
   - How it works section (3 steps)
   - Featured restaurants carousel
   - Cuisine categories grid
   - CTA buttons for login/register

2. **Home Dashboard**
   - Personalized greeting with user name
   - Search bar at top
   - Restaurants Near You (geolocation-based)
   - Top Rated This Week
   - Perfect for Date Night filter
   - Great for Families filter
   - Cuisine chips horizontal scroll
   - Newly Added restaurants

3. **Explore/Search**
   - Live autocomplete search
   - Grid/List/Map view toggle
   - Map with interactive pins
   - "Near Me" button (browser geolocation)
   - Filter panel (cuisine, occasion, price, rating, availability, distance)
   - Sort options (nearest, top rated, most popular, newest)
   - Results count display

4. **Restaurant Profile**
   - Full-width cover image + gallery lightbox
   - Restaurant info (name, cuisine, occasion, rating, price, distance)
   - Description and contact details
   - Embedded map + "Get Directions" button
   - Interactive table map
   - Menu organized by category
   - Reviews and ratings section
   - "Book a Table" sticky button

5. **Booking Flow**
   - Step 1: Date + time slot selection
   - Step 2: Guest count selection
   - Step 3: Table selection from map
   - Step 4: Allergen declaration (14 allergens + free text)
   - Step 5: Optional menu browsing
   - Step 6: Summary + confirmation
   - Confirmation page with reference number
   - Email confirmation sent

6. **My Bookings**
   - Tabs: Upcoming, Past, Cancelled
   - Booking cards with details
   - Cancel upcoming booking
   - Leave review for completed

7. **Profile**
   - Edit name and avatar
   - Email preferences
   - Favourite restaurants
   - Change password
   - Logout

### Hotel Representative Features
1. **Onboarding**
   - Business details registration
   - Restaurant profile submission
   - "Pending Approval" page until admin verify

2. **Dashboard**
   - Stats: Today's bookings, Pending, Total, Rating
   - Recent bookings table
   - Quick shortcuts

3. **Restaurant Editor**
   - Edit all restaurant details
   - Cover image upload (drag-drop)
   - Photo gallery management
   - Table map upload

4. **Table Manager**
   - Grid view of tables
   - Add/Edit/Delete tables
   - Toggle availability
   - Drag-drop positioning on map

5. **Menu Manager**
   - Create/manage categories
   - Add/Edit/Delete items
   - Item details (name, description, price, image, allergens)
   - Drag to reorder
   - Toggle availability

6. **Bookings Manager**
   - Full booking list with filters
   - Booking details (customer, date, time, table, guests, allergens, requests, status)
   - Confirm/Reject actions
   - Real-time updates
   - Email notifications on status change
   - Export to CSV

7. **Analytics**
   - Bookings over time (line chart)
   - Most booked tables (bar chart)
   - Busiest days/time
   - Average guest count

### Admin Features
1. **Dashboard**
   - Stats: Users, Restaurants, Today's Bookings, Pending verifications
   - Recent activity feed

2. **Verification Queue**
   - Pending restaurants list
   - View all details and images
   - Approve/Reject with note

3. **User Management**
   - Searchable user table
   - Filter by role, status, date
   - Suspend/Reactivate accounts
   - View user details and bookings

4. **Restaurant Management**
   - Searchable restaurant table
   - Filter by status
   - View full details
   - Deactivate/Remove

5. **Booking Overview**
   - Platform-wide bookings
   - Filters and statistics

---

## 8. API Endpoints (tRPC Routers)

### auth
- `auth.register` - Create new user
- `auth.login` - Authenticate user
- `auth.logout` - End session
- `auth.resetPassword` - Password reset
- `auth.getSession` - Get current session

### user
- `user.me` - Get current user
- `user.update` - Update profile
- `user.updateAvatar` - Update avatar
- `user.getFavourites` - Get saved restaurants
- `user.addFavourite` - Save restaurant
- `user.removeFavourite` - Unsave restaurant
- `user.getBookings` - Get user bookings
- `user.getNotifications` - Get notifications
- `user.markNotificationRead` - Mark as read

### restaurant
- `restaurant.list` - List with filters
- `restaurant.getById` - Get single restaurant
- `restaurant.search` - Search with autocomplete
- `restaurant.getNearby` - Get nearby restaurants
- `restaurant.getFeatured` - Get featured restaurants
- `restaurant.getCategories` - Get by occasion/cuisine
- `restaurant.getImages` - Get gallery images
- `restaurant.getMenu` - Get menu items

### restaurant.rep
- `rep.restaurant.create` - Submit new restaurant
- `rep.restaurant.update` - Update restaurant
- `rep.restaurant.uploadImage` - Upload image
- `rep.restaurant.uploadMap` - Upload table map

### table
- `table.list` - Get restaurant tables
- `table.create` - Add table
- `table.update` - Update table
- `table.delete` - Remove table
- `table.toggleAvailability` - Toggle availability

### menu
- `menu.getCategories` - Get menu categories
- `menu.createCategory` - Create category
- `menu.updateCategory` - Update category
- `menu.deleteCategory` - Delete category
- `menu.getItems` - Get menu items
- `menu.createItem` - Add item
- `menu.updateItem` - Update item
- `menu.deleteItem` - Delete item
- `menu.reorderItems` - Reorder items

### booking
- `booking.create` - Create booking
- `booking.getById` - Get booking details
- `booking.getCustomerBookings` - Customer bookings
- `booking.getRestaurantBookings` - Restaurant bookings
- `booking.updateStatus` - Confirm/Reject/Cancel
- `booking.cancel` - Customer cancel
- `booking.export` - Export to CSV

### review
- `review.create` - Add review
- `review.getByRestaurant` - Restaurant reviews
- `review.getByCustomer` - Customer reviews

### admin
- `admin.getDashboard` - Dashboard stats
- `admin.getUsers` - User list
- `admin.toggleUserStatus` - Suspend/Activate
- `admin.getRestaurants` - Restaurant list
- `admin.verifyRestaurant` - Approve/Reject
- `admin.deactivateRestaurant` - Deactivate
- `admin.getBookings` - All bookings

---

## 9. Acceptance Criteria

### Authentication
- [ ] User can register with email/password and role selection
- [ ] User can login with email/password
- [ ] User can login with Google OAuth
- [ ] User receives password reset email
- [ ] Session persists across page refreshes
- [ ] Role-based access control works correctly

### Customer Features
- [ ] Landing page displays correctly with all sections
- [ ] Home shows personalized content based on location
- [ ] Search returns relevant results with autocomplete
- [ ] Map view shows restaurants as interactive pins
- [ ] Filters work correctly and update results
- [ ] Restaurant profile shows all information
- [ ] Table map is interactive and zoomable
- [ ] Booking flow completes all 6 steps
- [ ] Booking confirmation shows reference number
- [ ] My bookings displays all statuses correctly
- [ ] Profile edit saves changes

### Hotel Rep Features
- [ ] Pending approval page shows for unverified reps
- [ ] Dashboard shows accurate statistics
- [ ] Restaurant editor saves all fields
- [ ] Image upload works with drag-drop
- [ ] Table manager CRUD operations work
- [ ] Menu manager CRUD operations work
- [ ] Booking confirmation/rejection works
- [ ] CSV export generates correct data
- [ ] Analytics charts display correctly

### Admin Features
- [ ] Dashboard shows accurate platform stats
- [ ] Restaurant verification approves/rejects correctly
- [ ] User management suspends/reactivate works
- [ ] Restaurant management deactivates correctly
- [ ] Booking overview shows all platform bookings

### Visual/UX
- [ ] Design matches specified color palette
- [ ] Typography uses specified fonts
- [ ] Responsive on mobile, tablet, desktop
- [ ] Loading states show skeletons
- [ ] Error states display helpful messages
- [ ] Animations are smooth and purposeful

---

## 10. File Structure

```
/Users/rohith/Desktop/PROJECTS/loaditup
├── SPEC.md
├── package.json
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── .env
├── supabase/
│   ├── schema.sql
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── register/rep/page.tsx
│   │   ├── (customer)/
│   │   │   ├── home/page.tsx
│   │   │   ├── explore/page.tsx
│   │   │   ├── restaurants/[id]/page.tsx
│   │   │   ├── book/[restaurantId]/page.tsx
│   │   │   ├── bookings/page.tsx
│   │   │   └── profile/page.tsx
│   │   ├── (rep)/
│   │   │   ├── rep/page.tsx
│   │   │   ├── rep/restaurant/page.tsx
│   │   │   ├── rep/tables/page.tsx
│   │   │   ├── rep/menu/page.tsx
│   │   │   └── rep/bookings/page.tsx
│   │   ├── (admin)/
│   │   │   ├── admin/page.tsx
│   │   │   └── admin/users/page.tsx
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       └── trpc/[trpc]/route.ts
│   ├── components/
│   │   ├── ui/
│   │   ├── forms/
│   │   ├── restaurant/
│   │   ├── booking/
│   │   └── layout/
│   ├── server/
│   │   ├── db.ts
│   │   ├── auth.ts
│   │   ├── trpc.ts
│   │   └── routers/
│   ├── lib/
│   │   ├── utils.ts
│   │   ├── constants.ts
│   │   └── validators.ts
│   ├── hooks/
│   └── stores/
└── public/
    └── images/
```
