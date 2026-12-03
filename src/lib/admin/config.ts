export type Row = Record<string, unknown>;
export type Field = {key: string; label: string; type?: string; required?: boolean; options?: string[]};
export const sections = {
  books: {
    title: 'Book inventory',
    description: 'Every copy, its donor, and where it stands.',
    singular: 'book',
    columns: ['bookName', 'author', 'class', 'utbn', 'donor_name', 'status'],
    filters: ['active', 'issue', 'lost', 'inactive'],
    fields: [
      {key: 'bookName', label: 'Book title', required: true},
      {key: 'author', label: 'Author', required: true},
      {key: 'class', label: 'Class / category', required: true},
    ],
  },
  people: {
    title: 'People',
    description:
      'One list for everyone who donates or borrows. Search by name, phone, email or reference number.',
    singular: 'person',
    columns: ['name', 'customerId', 'phone', 'email', 'status'],
    filters: ['donor', 'borrower', 'active', 'inactive'],
    fields: [
      {key: 'name', label: 'Full name', required: true},
      {key: 'email', label: 'Email address', type: 'email', required: true},
      {key: 'phone', label: 'Phone number', type: 'tel', required: true},
      {key: 'address', label: 'Address', type: 'textarea'},
      {
        key: 'bloodGroup',
        label: 'Blood group',
        options: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      },
    ],
  },
  loans: {
    title: 'Issued books',
    description: 'Issue books, track due dates, and follow up with readers.',
    singular: 'issued book',
    columns: ['orderNo', 'name', 'issueDate', 'endDate', 'status'],
    filters: ['issue', 'overdue', 'partial_return', 'return', 'lost', 'closed_correction', 'cancelled'],
    fields: [],
  },
  donations: {
    title: 'Donations',
    description: 'Register donated copies and keep every contribution linked to its donor.',
    singular: 'donation',
    columns: ['orderNo', 'name', 'issueDate', 'status'],
    filters: ['new', 'cancelled'],
    fields: [],
  },
  returns: {
    title: 'Return books',
    description:
      'Search by borrower, phone, reference or scanned UTBN. Open an issued book record to select returned copies.',
    singular: 'return',
    columns: ['orderNo', 'name', 'phone', 'endDate', 'status'],
    filters: ['overdue', 'issue', 'partial_return'],
    fields: [],
  },
  members: {
    title: 'Members',
    description: 'Manage your community of people willing to help.',
    singular: 'member',
    columns: ['name', 'memberId', 'email', 'phone', 'city', 'status'],
    filters: ['active', 'inactive'],
    fields: [
      {key: 'name', label: 'Full name', required: true},
      {key: 'email', label: 'Email', type: 'email', required: true},
      {key: 'phone', label: 'Phone', type: 'tel', required: true},
      {
        key: 'bloodgroup',
        label: 'Blood group',
        options: ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      },
      {key: 'city', label: 'City', required: true},
      {key: 'address', label: 'Address', type: 'textarea'},
      {key: 'purpose', label: 'Purpose of joining', type: 'textarea', required: true},
    ],
  },
  submissions: {
    title: 'Inbox',
    description: 'New enquiries and membership applications from the website.',
    singular: 'submission',
    columns: ['name', 'kind', 'subject', 'email', 'created_at', 'status'],
    filters: ['new', 'reviewed', 'archived', 'contact', 'membership'],
    fields: [],
  },
  contacts: {
    title: 'Contact archive',
    description: 'Enquiries preserved from the original website.',
    singular: 'contact',
    columns: ['name', 'email', 'phone', 'subject', 'status'],
    filters: [],
    fields: [],
  },
  feedback: {
    title: 'Feedback archive',
    description: 'Feedback preserved from the original website.',
    singular: 'feedback',
    columns: ['name', 'email', 'phone', 'feedback', 'status'],
    filters: [],
    fields: [],
  },
  authors: {
    title: 'Authors',
    description: 'Keep your author directory clear and consistent.',
    singular: 'author',
    columns: ['title', 'created_at', 'status'],
    filters: ['active', 'inactive'],
    fields: [{key: 'title', label: 'Author name', required: true}],
  },
  classes: {
    title: 'Classes & categories',
    description: 'Organise learning materials so they are easy to find.',
    singular: 'category',
    columns: ['title', 'created_at', 'status'],
    filters: ['active', 'inactive'],
    fields: [{key: 'title', label: 'Class / category name', required: true}],
  },
  audit: {
    title: 'Activity log',
    description: 'A traceable record of work across the book bank.',
    singular: 'activity',
    columns: ['summary', 'name', 'entity', 'action', 'created_at'],
    filters: [],
    fields: [],
  },
} satisfies Record<
  string,
  {
    title: string;
    description: string;
    singular: string;
    columns: string[];
    filters: string[];
    fields: Field[];
  }
>;
export type Section = keyof typeof sections;
export const labels: Record<string, string> = {
  bookName: 'Book title',
  author: 'Author',
  class: 'Class',
  utbn: 'UTBN',
  donor_name: 'Donated by',
  status: 'Status',
  name: 'Name',
  customerId: 'Person ID',
  memberId: 'Reference',
  email: 'Email address',
  phone: 'Phone',
  type: 'Type',
  orderNo: 'Reference',
  issueDate: 'Issue / donation date',
  endDate: 'Due date',
  city: 'City',
  kind: 'Type',
  subject: 'Subject',
  created_at: 'Created',
  title: 'Name',
  summary: 'Activity',
  entity: 'Section',
  action: 'Action',
  feedback: 'Feedback',
  message: 'Message',
  address: 'Address',
  blood_group: 'Blood group',
  updated_at: 'Last changed',
};
export function display(value: unknown) {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value, null, 2);
  const str = String(value);
  // A full timestamp from the database reads as a date and time in India.
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str) && !isNaN(Date.parse(str)))
    return new Date(str).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  const names: Record<string, string> = {
    donar: 'Donor',
    customer: 'Borrower',
    donor: 'Donor',
    borrower: 'Borrower',
    active: 'Active',
    issue: 'Issued',
    partial_return: 'Partial return',
    new: 'New',
    return: 'Returned',
    inactive: 'Archived',
    lost: 'Lost',
    membership: 'Membership',
    contact: 'Enquiry',
    closed_correction: 'Closed by correction',
    cancelled: 'Cancelled',
    reviewed: 'Reviewed',
    archived: 'Archived',
    corrected: 'Historical correction',
    historical_return: 'Historical return',
  };
  return names[str] || str.replaceAll('_', ' ');
}
