import { EVENT_CATEGORIES } from '../utils/categories.js';

const CATEGORY_PILLS = ['ALL', ...EVENT_CATEGORIES];

export function SearchFilters({
  filters,
  onChange,
  onApply,
  onClear,
  onSelectCategory,
  loading = false,
}) {
  const handleFieldChange = (field) => (e) => {
    onChange({ ...filters, [field]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply(filters);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2.5">
        {CATEGORY_PILLS.map((pill) => {
          const value = pill === 'ALL' ? '' : pill;
          const isActive =
            (filters.category || '').toLowerCase() === value.toLowerCase();

          return (
            <button
              key={pill}
              type="button"
              onClick={() => onSelectCategory(value)}
              className={`brutal-btn font-mono-label text-xs uppercase tracking-widest px-4 py-2 cursor-pointer ${
                isActive
                  ? 'bg-[#181615] text-[#F4F0E6]'
                  : 'bg-white text-[#181615]'
              }`}
            >
              {pill}
            </button>
          );
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-2 border-[#181615] bg-white brutal-shadow p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end"
      >
        <div className="lg:col-span-2">
          <label
            htmlFor="filter-name"
            className="block font-mono-label text-[11px] uppercase tracking-wider mb-1"
          >
            Event Name
          </label>
          <input
            id="filter-name"
            type="text"
            value={filters.name}
            onChange={handleFieldChange('name')}
            placeholder="Search event title..."
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="filter-venue"
            className="block font-mono-label text-[11px] uppercase tracking-wider mb-1"
          >
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={handleFieldChange('venue')}
            placeholder="City or venue"
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="filter-start-date"
            className="block font-mono-label text-[11px] uppercase tracking-wider mb-1"
          >
            Start Date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={handleFieldChange('startDate')}
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="filter-end-date"
            className="block font-mono-label text-[11px] uppercase tracking-wider mb-1"
          >
            End Date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={handleFieldChange('endDate')}
            className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-3 py-2 text-sm focus:outline-none focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="filter-min-price"
              className="block font-mono-label text-[11px] uppercase tracking-wider mb-1"
            >
              Min Price
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              value={filters.minPrice}
              onChange={handleFieldChange('minPrice')}
              placeholder="0"
              className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-2.5 py-2 text-sm focus:outline-none focus:bg-white"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block font-mono-label text-[11px] uppercase tracking-wider mb-1"
            >
              Max Price
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              value={filters.maxPrice}
              onChange={handleFieldChange('maxPrice')}
              placeholder="5000"
              className="w-full border-2 border-[#181615] bg-[#F4F0E6]/40 px-2.5 py-2 text-sm focus:outline-none focus:bg-white"
            />
          </div>
        </div>

        <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClear}
            disabled={loading}
            className="brutal-btn bg-white text-[#181615] font-mono-label text-xs uppercase tracking-widest px-5 py-2 cursor-pointer"
          >
            Clear
          </button>
          <button
            type="submit"
            disabled={loading}
            className="brutal-btn bg-[#B85332] text-white font-mono-label text-xs uppercase tracking-widest px-6 py-2 cursor-pointer"
          >
            {loading ? 'Searching...' : 'Apply Filters'}
          </button>
        </div>
      </form>
    </div>
  );
}
