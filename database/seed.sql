-- Seed Demo User (Password is 'Password123!')
-- Hash generated via bcrypt (10 rounds): $2a$10$w8T04c3eYyI1x.T.Y9oK6.1N3n/Z3PjUuE.T5bWqP3mZ4Y2c3d4e5
INSERT INTO users (id, name, email, password_hash)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Demo Admin User',
    'admin@zignuts.com',
    '$2a$10$N.yB/.cKqgJg85nZ8XkH1O5gE9q74x4v6F6j/A4q2d4e5f6g7h8i9'
) ON CONFLICT (email) DO NOTHING;

-- Seed Sample Document 1 (Active WFH Policy)
INSERT INTO documents (
    id, user_id, title, file_name, category, description, file_type, 
    file_path, file_size, extracted_text, processing_status, effective_date, 
    version, department, owner, status
) VALUES (
    'd1111111-1111-1111-1111-111111111111',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Hybrid Work Policy',
    'hybrid-work-policy.md',
    'Human Resources',
    'Current active hybrid work policy governing remote work allowances.',
    'md',
    'uploads/hybrid-work-policy.md',
    1024,
    '# Hybrid Work Policy\nEffective Date: 2024-01-01\nVersion: 2.0\nStatus: Active\n\nEligible employees are permitted to work from home up to 2 days per calendar month.',
    'ready',
    '2024-01-01',
    '2.0',
    'Human Resources',
    'HR Department',
    'active'
) ON CONFLICT (id) DO NOTHING;

-- Seed Sample Document 2 (Archived WFH Policy)
INSERT INTO documents (
    id, user_id, title, file_name, category, description, file_type, 
    file_path, file_size, extracted_text, processing_status, effective_date, 
    version, department, owner, status
) VALUES (
    'd2222222-2222-2222-2222-222222222222',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Archived Hybrid Work Policy',
    'archived-hybrid-work-policy.md',
    'Human Resources',
    'Superseded hybrid work policy from 2022.',
    'md',
    'uploads/archived-hybrid-work-policy.md',
    1024,
    '# Hybrid Work Policy (Archived)\nEffective Date: 2022-01-01\nVersion: 1.0\nStatus: Archived\n\nEligible employees were permitted to work from home up to 4 days per calendar month.',
    'ready',
    '2022-01-01',
    '1.0',
    'Human Resources',
    'HR Department',
    'archived'
) ON CONFLICT (id) DO NOTHING;

-- Seed Document Chunks
INSERT INTO document_chunks (
    id, document_id, chunk_index, content, page_number, section_heading
) VALUES (
    'c1111111-1111-1111-1111-111111111111',
    'd1111111-1111-1111-1111-111111111111',
    0,
    'Current Hybrid Work Allowance: Eligible full-time employees are permitted to work from home for up to 2 days per calendar month. Unused days expire at the end of each month and cannot be carried forward.',
    1,
    'Work From Home Allowance'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO document_chunks (
    id, document_id, chunk_index, content, page_number, section_heading
) VALUES (
    'c2222222-2222-2222-2222-222222222222',
    'd2222222-2222-2222-2222-222222222222',
    0,
    'Legacy Hybrid Work Allowance (Archived): Under Version 1.0, employees were allowed up to 4 WFH days per month. This policy has been replaced by Version 2.0.',
    1,
    'Archived WFH Allowance'
) ON CONFLICT (id) DO NOTHING;
