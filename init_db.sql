-- COREPREP Database Initialization
-- Complete schema with all tables, indexes, and seed data

-- ============================================
-- TABLE CREATION
-- ============================================

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255),
  target_roles VARCHAR(255)[] DEFAULT ARRAY[]::VARCHAR(255)[],
  experience_level VARCHAR(50) DEFAULT 'junior',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Subjects table
CREATE TABLE subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Additional user info for customization
CREATE TABLE additional_user_info (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  preferred_interview_duration INT DEFAULT 30,
  difficulty_preference VARCHAR(50) DEFAULT 'medium',
  topics_focus JSONB DEFAULT '[]'::jsonb,
  target_companies VARCHAR(255)[] DEFAULT ARRAY[]::VARCHAR(255)[],
  communication_style VARCHAR(50) DEFAULT 'formal',
  pace VARCHAR(50) DEFAULT 'moderate',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Questions table
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  type VARCHAR(50),
  options JSONB,
  answer JSONB,
  explanation TEXT,
  topic VARCHAR(255),
  difficulty VARCHAR(50) DEFAULT 'medium',
  target_roles VARCHAR(255)[] DEFAULT ARRAY[]::VARCHAR(255)[],
  interview_category VARCHAR(50) DEFAULT 'behavioral',
  time_estimate_seconds INT DEFAULT 180,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Progress table (user progress per subject)
CREATE TABLE progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  total_answered INT DEFAULT 0,
  correct INT DEFAULT 0,
  streak INT DEFAULT 0,
  last_activity TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, subject_id)
);

-- Attempts table (individual question attempts)
CREATE TABLE attempts (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected JSONB,
  is_correct BOOLEAN,
  time_taken_ms INT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Bookmarks table
CREATE TABLE bookmarks (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, question_id)
);

-- Leaderboard table
CREATE TABLE leaderboard (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  points INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Mocks table (interview mock results)
CREATE TABLE mocks (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  duration_seconds INT,
  score INT,
  details JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Buddies table (friend requests and friendships)
CREATE TABLE buddies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  buddy_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(50) DEFAULT 'requested',
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, buddy_id)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX idx_questions_subject_id ON questions(subject_id);
CREATE INDEX idx_questions_difficulty ON questions(difficulty);
CREATE INDEX idx_questions_target_roles ON questions USING GIN(target_roles);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_target_roles ON users USING GIN(target_roles);
CREATE INDEX idx_progress_user_id ON progress(user_id);
CREATE INDEX idx_attempts_user_id ON attempts(user_id);
CREATE INDEX idx_attempts_question_id ON attempts(question_id);
CREATE INDEX idx_bookmarks_user_id ON bookmarks(user_id);
CREATE INDEX idx_buddies_user_id ON buddies(user_id);
CREATE INDEX idx_buddies_buddy_id ON buddies(buddy_id);
CREATE INDEX idx_leaderboard_points ON leaderboard(points DESC);

-- ============================================
-- SEED DATA
-- ============================================

-- Sample subjects (5 core topics)
INSERT INTO subjects (id, name, slug) VALUES
  (gen_random_uuid(), 'Database Management Systems', 'dbms'),
  (gen_random_uuid(), 'Operating Systems', 'os'),
  (gen_random_uuid(), 'Networking', 'networking'),
  (gen_random_uuid(), 'Data Structures', 'ds'),
  (gen_random_uuid(), 'Algorithms', 'algorithms')
ON CONFLICT DO NOTHING;

-- Sample interview questions (110 questions across 5 topics)
-- DBMS Questions (22)
INSERT INTO questions (id, subject_id, content, type, answer, explanation, topic, difficulty, created_at)
SELECT gen_random_uuid(), (SELECT id FROM subjects WHERE slug = 'dbms'), content, 'mcq', answer::jsonb, explanation, 'Database Fundamentals', difficulty, NOW()
FROM (VALUES
  ('What is ACID in databases?', '{"id": "atomic"}', 'ACID stands for Atomicity, Consistency, Isolation, Durability - key properties ensuring reliable database transactions.', 'easy'),
  ('Explain normalization in DBMS.', '{"id": "eliminate"}', 'Normalization eliminates data redundancy and dependency by organizing data into separate tables with proper relationships.', 'medium'),
  ('What is a transaction in SQL?', '{"id": "atomic_unit"}', 'A transaction is an atomic unit of work that either completely succeeds or completely fails, ensuring data integrity.', 'easy'),
  ('Difference between Primary Key and Unique Key?', '{"id": "null"}', 'Primary Key cannot be NULL and uniquely identifies each record; Unique Key can be NULL and ensures uniqueness.', 'medium'),
  ('What is a foreign key?', '{"id": "reference"}', 'A foreign key is a column or set of columns that references the primary key of another table, maintaining referential integrity.', 'easy'),
  ('Explain SQL joins.', '{"id": "combine"}', 'Joins combine rows from two or more tables: INNER (common), LEFT (left table all), RIGHT (right table all), FULL (all rows).', 'medium'),
  ('What is an index in databases?', '{"id": "speed"}', 'An index is a data structure that improves the speed of data retrieval operations, similar to a book index.', 'medium'),
  ('What are the normal forms in database design?', '{"id": "1nf_2nf"}', '1NF (atomic values), 2NF (no partial dependency), 3NF (no transitive dependency), BCNF (stricter 3NF).', 'hard'),
  ('What is denormalization?', '{"id": "duplicate"}', 'Denormalization intentionally introduces redundancy to improve query performance, trading storage for speed.', 'hard'),
  ('Explain database sharding.', '{"id": "distribute"}', 'Sharding divides data horizontally across multiple servers based on a shard key, enabling horizontal scalability.', 'hard'),
  ('What is a VIEW in SQL?', '{"id": "virtual_table"}', 'A VIEW is a virtual table created from a SQL query, providing a simplified or security-restricted view of data.', 'medium'),
  ('Difference between DELETE and TRUNCATE.', '{"id": "rollback"}', 'DELETE removes rows individually (can be rolled back), TRUNCATE removes all rows (cannot be rolled back).', 'medium'),
  ('What is a stored procedure?', '{"id": "compiled"}', 'A stored procedure is precompiled SQL code stored in the database that can be executed with parameters.', 'medium'),
  ('Explain database locking.', '{"id": "concurrent"}', 'Locking prevents concurrent access conflicts by restricting how data can be accessed simultaneously.', 'hard'),
  ('What is a deadlock in databases?', '{"id": "circular_wait"}', 'A deadlock occurs when two transactions wait for each other indefinitely, requiring detection and resolution.', 'hard'),
  ('What is database replication?', '{"id": "copy_data"}', 'Replication copies database content from one server to another for redundancy, backup, and load distribution.', 'hard'),
  ('Explain COMMIT and ROLLBACK.', '{"id": "control"}', 'COMMIT saves transaction changes; ROLLBACK undoes them, ensuring data consistency.', 'medium'),
  ('What is a cursor in SQL?', '{"id": "pointer"}', 'A cursor is a pointer to a result set allowing row-by-row processing of query results.', 'medium'),
  ('What are aggregate functions?', '{"id": "sum_avg_max"}', 'Aggregate functions (SUM, AVG, MAX, MIN, COUNT) perform calculations on multiple rows returning a single value.', 'easy'),
  ('Explain GROUP BY and HAVING.', '{"id": "group_filter"}', 'GROUP BY groups rows, HAVING filters grouped results (WHERE filters before grouping, HAVING after).', 'medium'),
  ('What is a trigger in SQL?', '{"id": "automatic_action"}', 'A trigger is code that executes automatically in response to events (INSERT, UPDATE, DELETE) on a table.', 'hard'),
  ('Explain CASCADE in foreign keys.', '{"id": "cascade_delete"}', 'CASCADE automatically deletes child records when parent record is deleted, maintaining referential integrity.', 'hard')
) AS q(content, answer, explanation, difficulty);

-- OS Questions (22)
INSERT INTO questions (id, subject_id, content, type, answer, explanation, topic, difficulty, created_at)
SELECT gen_random_uuid(), (SELECT id FROM subjects WHERE slug = 'os'), content, 'mcq', answer::jsonb, explanation, 'Operating Systems', difficulty, NOW()
FROM (VALUES
  ('What is a process in OS?', '{"id": "program_execution"}', 'A process is an instance of a program in execution with its own memory space, resources, and state.', 'easy'),
  ('Difference between process and thread.', '{"id": "memory_sharing"}', 'Process has separate memory; thread shares memory with other threads of the same process (lightweight).', 'medium'),
  ('What is context switching?', '{"id": "save_restore"}', 'Context switching saves current process state and restores another process state, enabling multitasking.', 'medium'),
  ('Explain scheduling algorithms.', '{"id": "cpu_allocation"}', 'Scheduling determines CPU allocation: FCFS, SJF, Round Robin, Priority-based, ensuring fair resource distribution.', 'hard'),
  ('What is deadlock?', '{"id": "circular_wait_os"}', 'Deadlock occurs when processes wait for resources held by others, creating circular dependency.', 'hard'),
  ('Explain virtual memory.', '{"id": "secondary_storage"}', 'Virtual memory uses secondary storage (disk) as extension of RAM, allowing programs larger than physical memory.', 'hard'),
  ('What is paging?', '{"id": "fixed_size"}', 'Paging divides memory into fixed-size pages, reducing fragmentation and enabling efficient memory management.', 'hard'),
  ('Explain segmentation.', '{"id": "variable_size"}', 'Segmentation divides memory into variable-size segments, each representing logical program units.', 'hard'),
  ('What is a semaphore?', '{"id": "synchronization_primitive"}', 'A semaphore is a synchronization primitive (counter-based) controlling access to shared resources.', 'hard'),
  ('What is a mutex?', '{"id": "mutual_exclusion"}', 'A mutex ensures only one thread/process accesses a critical section at a time (binary semaphore).', 'medium'),
  ('Explain race condition.', '{"id": "simultaneous_access"}', 'Race condition occurs when multiple threads access shared data simultaneously, causing unpredictable results.', 'hard'),
  ('What is CPU scheduling?', '{"id": "cpu_time_allocation"}', 'CPU scheduling determines which process gets CPU time, optimizing throughput, wait time, and response time.', 'medium'),
  ('Explain memory fragmentation.', '{"id": "wasted_space"}', 'Fragmentation wastes memory: external (gaps between segments) or internal (unused space within segments).', 'hard'),
  ('What is a page fault?', '{"id": "page_not_in_memory"}', 'Page fault occurs when requested page is not in physical memory, requiring disk retrieval (expensive).', 'hard'),
  ('Explain LRU cache.', '{"id": "least_recently_used"}', 'LRU evicts least recently used page when memory is full, optimizing page replacement efficiency.', 'hard'),
  ('What is file system?', '{"id": "data_organization"}', 'File system organizes and manages data storage, providing hierarchical directory structure and access methods.', 'medium'),
  ('Explain inode in file systems.', '{"id": "file_metadata"}', 'An inode stores file metadata (permissions, size, timestamps) and points to data blocks.', 'hard'),
  ('What is DMA?', '{"id": "direct_memory_access"}', 'DMA allows peripheral devices to access memory directly without CPU intervention, improving performance.', 'hard'),
  ('Explain interrupt handling.', '{"id": "signal_processing"}', 'Interrupt handling responds to signals from devices/processors, temporarily suspending current process.', 'hard'),
  ('What is a bootloader?', '{"id": "firmware_code"}', 'Bootloader is firmware code that initializes hardware and loads the operating system into memory.', 'medium'),
  ('What is a system call?', '{"id": "kernel_interface"}', 'A system call is an interface allowing user programs to request services from the operating system kernel.', 'medium'),
  ('Explain thrashing in virtual memory.', '{"id": "excessive_paging"}', 'Thrashing occurs when system spends more time swapping pages than executing, severely degrading performance.', 'hard')
) AS q(content, answer, explanation, difficulty);

-- Networking Questions (22)
INSERT INTO questions (id, subject_id, content, type, answer, explanation, topic, difficulty, created_at)
SELECT gen_random_uuid(), (SELECT id FROM subjects WHERE slug = 'networking'), content, 'mcq', answer::jsonb, explanation, 'Networking', difficulty, NOW()
FROM (VALUES
  ('What is TCP?', '{"id": "transmission_control"}', 'TCP (Transmission Control Protocol) is a connection-oriented protocol ensuring reliable, ordered data delivery.', 'easy'),
  ('Difference between TCP and UDP.', '{"id": "connection_oriented"}', 'TCP is connection-oriented, reliable, ordered; UDP is connectionless, unreliable, fast (for real-time).', 'medium'),
  ('What is IP addressing?', '{"id": "network_identification"}', 'IP addresses identify devices on networks: IPv4 (32-bit), IPv6 (128-bit) for unique device identification.', 'easy'),
  ('Explain OSI model.', '{"id": "seven_layers"}', 'OSI has 7 layers: Physical, Data Link, Network, Transport, Session, Presentation, Application.', 'medium'),
  ('What is DNS?', '{"id": "domain_name_system"}', 'DNS translates domain names (google.com) to IP addresses, enabling user-friendly web navigation.', 'easy'),
  ('What is DHCP?', '{"id": "dynamic_host_config"}', 'DHCP automatically assigns IP addresses to devices, simplifying network configuration.', 'medium'),
  ('Explain ARP.', '{"id": "address_resolution_protocol"}', 'ARP maps IP addresses to MAC addresses on local networks, enabling physical device identification.', 'hard'),
  ('What is NAT?', '{"id": "network_address_translation"}', 'NAT translates private IP addresses to public ones, enabling multiple devices to share single IP.', 'hard'),
  ('Explain VPN.', '{"id": "virtual_private_network"}', 'VPN creates encrypted tunnel over public networks, ensuring secure remote access and privacy.', 'hard'),
  ('What is firewall?', '{"id": "security_barrier"}', 'Firewall filters network traffic, blocking unauthorized access while allowing legitimate communication.', 'medium'),
  ('What is routing?', '{"id": "path_selection"}', 'Routing determines optimal path for data packets across networks using routing tables and protocols.', 'hard'),
  ('Explain BGP.', '{"id": "border_gateway_protocol"}', 'BGP routes data between autonomous systems (ISPs), managing internet backbone routing decisions.', 'hard'),
  ('What is QoS?', '{"id": "quality_of_service"}', 'QoS manages bandwidth and latency, prioritizing critical traffic for optimal network performance.', 'hard'),
  ('Explain load balancing.', '{"id": "traffic_distribution"}', 'Load balancing distributes traffic across servers, improving performance and availability.', 'hard'),
  ('What is CDN?', '{"id": "content_delivery_network"}', 'CDN distributes content across geographically dispersed servers, reducing latency and bandwidth.', 'hard'),
  ('What is HTTPS?', '{"id": "secure_http"}', 'HTTPS encrypts HTTP with SSL/TLS, protecting data from interception and eavesdropping.', 'medium'),
  ('Explain SSL/TLS handshake.', '{"id": "key_exchange"}', 'SSL/TLS handshake establishes secure connection via key exchange, authentication, and cipher agreement.', 'hard'),
  ('What is WebSocket?', '{"id": "bidirectional_communication"}', 'WebSocket enables bidirectional real-time communication between client and server over HTTP.', 'hard'),
  ('What is packet loss?', '{"id": "dropped_packets"}', 'Packet loss occurs when data packets are dropped during transmission, degrading quality.', 'medium'),
  ('Explain latency.', '{"id": "transmission_delay"}', 'Latency is delay in data transmission across network, affecting real-time application performance.', 'medium'),
  ('What is subnet mask?', '{"id": "network_portion"}', 'Subnet mask divides IP address into network and host portions, enabling subnetting for network organization.', 'medium'),
  ('Explain port forwarding.', '{"id": "redirect_traffic"}', 'Port forwarding redirects network traffic from one port to another, enabling external access to internal services.', 'hard')
) AS q(content, answer, explanation, difficulty);

-- Data Structures Questions (22)
INSERT INTO questions (id, subject_id, content, type, answer, explanation, topic, difficulty, created_at)
SELECT gen_random_uuid(), (SELECT id FROM subjects WHERE slug = 'ds'), content, 'mcq', answer::jsonb, explanation, 'Data Structures', difficulty, NOW()
FROM (VALUES
  ('What is array?', '{"id": "contiguous_memory"}', 'Array is collection of elements stored in contiguous memory, allowing O(1) access via index.', 'easy'),
  ('What is linked list?', '{"id": "node_pointer"}', 'Linked list is collection of nodes where each node contains data and pointer to next node.', 'easy'),
  ('Difference between array and linked list.', '{"id": "access_method"}', 'Array: fast access (O(1)), slow insertion/deletion; Linked list: slow access (O(n)), fast insertion/deletion.', 'medium'),
  ('What is stack?', '{"id": "lifo"}', 'Stack (LIFO) allows insertion/deletion at one end, useful for undo/redo, recursion, expression evaluation.', 'medium'),
  ('What is queue?', '{"id": "fifo"}', 'Queue (FIFO) inserts at rear, deletes from front, used for BFS, task scheduling, load balancing.', 'medium'),
  ('What is binary tree?', '{"id": "max_two_children"}', 'Binary tree has nodes with max 2 children, basis for many efficient data structures.', 'medium'),
  ('What is BST?', '{"id": "ordered_tree"}', 'Binary Search Tree maintains left < parent < right, enabling O(log n) search on average.', 'hard'),
  ('What is AVL tree?', '{"id": "balanced_tree"}', 'AVL tree self-balances via rotations, maintaining height difference 1, ensuring O(log n) operations.', 'hard'),
  ('What is hash table?', '{"id": "key_value_map"}', 'Hash table maps keys to values via hash function, enabling O(1) average lookup.', 'hard'),
  ('Explain hash collision.', '{"id": "multiple_keys_same_hash"}', 'Hash collision occurs when different keys hash to same index, resolved via chaining or open addressing.', 'hard'),
  ('What is graph?', '{"id": "vertices_edges"}', 'Graph consists of vertices connected by edges, modeling networks, social connections, dependencies.', 'medium'),
  ('Difference between directed and undirected graph.', '{"id": "edge_direction"}', 'Directed: edges have direction (A to B); Undirected: edges bidirectional (A to B).', 'medium'),
  ('What is BFS?', '{"id": "breadth_first_search"}', 'BFS explores graph level-by-level using queue, finding shortest path in unweighted graphs.', 'hard'),
  ('What is DFS?', '{"id": "depth_first_search"}', 'DFS explores graph deeply using stack/recursion, useful for topological sort and cycle detection.', 'hard'),
  ('What is heap?', '{"id": "complete_binary_tree"}', 'Heap is complete binary tree where parent greater-than-or-equal/less-than-or-equal children, enabling O(log n) insertion/deletion.', 'hard'),
  ('Difference between min heap and max heap.', '{"id": "parent_child_order"}', 'Min heap: parent less-than-or-equal children; Max heap: parent greater-than-or-equal children.', 'medium'),
  ('What is trie?', '{"id": "prefix_tree"}', 'Trie stores strings as tree with shared prefixes, enabling O(m) search where m is string length.', 'hard'),
  ('What is segment tree?', '{"id": "interval_queries"}', 'Segment tree efficiently handles range queries and updates in O(log n) time.', 'hard'),
  ('What is union-find?', '{"id": "disjoint_set_union"}', 'Union-find data structure efficiently tracks connected components and checks connectivity.', 'hard'),
  ('What is priority queue?', '{"id": "ordered_queue_removal"}', 'Priority queue removes elements by priority (via heap), used in Dijkstra, task scheduling.', 'hard'),
  ('Explain double-ended queue.', '{"id": "both_ends_insertion"}', 'Deque allows insertion and deletion at both ends, more flexible than stack or queue.', 'medium'),
  ('What is skip list?', '{"id": "probabilistic_data_structure"}', 'Skip list probabilistically maintains sorted linked list with multiple levels for O(log n) search.', 'hard')
) AS q(content, answer, explanation, difficulty);

-- Algorithms Questions (22)
INSERT INTO questions (id, subject_id, content, type, answer, explanation, topic, difficulty, created_at)
SELECT gen_random_uuid(), (SELECT id FROM subjects WHERE slug = 'algorithms'), content, 'mcq', answer::jsonb, explanation, 'Algorithms', difficulty, NOW()
FROM (VALUES
  ('What is Big O notation?', '{"id": "time_complexity_upper_bound"}', 'Big O describes worst-case time complexity, measuring how algorithm performance scales with input size.', 'easy'),
  ('Explain bubble sort.', '{"id": "adjacent_swap"}', 'Bubble sort repeatedly swaps adjacent elements if in wrong order, O(n^2) time, stable, in-place.', 'easy'),
  ('Explain quick sort.', '{"id": "divide_and_conquer_partition"}', 'Quick sort partitions array around pivot recursively, O(n log n) average, O(n^2) worst, in-place.', 'hard'),
  ('Explain merge sort.', '{"id": "divide_merge_sort"}', 'Merge sort divides into halves recursively then merges, O(n log n) worst/average, stable, O(n) space.', 'hard'),
  ('What is binary search?', '{"id": "halving_range_search"}', 'Binary search halves search range each iteration on sorted data, O(log n) time, requires sorted input.', 'medium'),
  ('Explain linear search.', '{"id": "sequential_element_check"}', 'Linear search checks each element sequentially, O(n) time, works on unsorted data.', 'easy'),
  ('What is dynamic programming?', '{"id": "overlapping_subproblems_memoization"}', 'DP solves problems by breaking into overlapping subproblems, memoizing results for efficiency.', 'hard'),
  ('Explain greedy algorithm.', '{"id": "locally_optimal_choice"}', 'Greedy makes locally optimal choice at each step, fast but does not always find global optimum.', 'medium'),
  ('What is backtracking?', '{"id": "explore_abandon_unsuccessful_paths"}', 'Backtracking explores all possibilities, abandoning paths that violate constraints.', 'hard'),
  ('Explain Dijkstra algorithm.', '{"id": "shortest_path_weighted_graph"}', 'Dijkstra finds shortest path in weighted graph from source to all vertices, O((V+E) log V).', 'hard'),
  ('Explain Floyd-Warshall.', '{"id": "all_pairs_shortest_path"}', 'Floyd-Warshall finds shortest paths between all vertex pairs, O(V^3) time, dynamic programming.', 'hard'),
  ('What is DFS application?', '{"id": "topological_sort_cycle_detection"}', 'DFS applications include topological sorting, cycle detection, connected components.', 'hard'),
  ('Explain Kruskal algorithm.', '{"id": "minimum_spanning_tree_greedy"}', 'Kruskal finds MST by greedily adding smallest edges without forming cycles, O(E log E).', 'hard'),
  ('Explain Prim algorithm.', '{"id": "minimum_spanning_tree_grow_tree"}', 'Prim builds MST by growing tree, always adding minimum edge connecting tree to new vertex.', 'hard'),
  ('What is KMP algorithm?', '{"id": "string_matching_pattern_search"}', 'KMP efficiently finds pattern in text using failure function, O(n+m) time versus O(nm) naive.', 'hard'),
  ('What is suffix array?', '{"id": "sorted_suffixes_fast_search"}', 'Suffix array sorts all string suffixes, enabling efficient string searching and pattern matching.', 'hard'),
  ('Explain two pointer technique.', '{"id": "simultaneous_iteration_pointers"}', 'Two pointers move from opposite ends or different speeds, solving array intersection problems efficiently.', 'medium'),
  ('What is sliding window?', '{"id": "fixed_subarray_problems"}', 'Sliding window maintains fixed window moving across array, solving subarray/substring problems efficiently.', 'medium'),
  ('Explain subset generation.', '{"id": "all_combinations_bit_manipulation"}', 'Subset generation creates all 2^n possible combinations, via backtracking or bit manipulation.', 'hard'),
  ('What is memoization?', '{"id": "cache_recursive_results"}', 'Memoization caches recursive results to avoid recomputation, converting exponential to polynomial time.', 'hard'),
  ('Explain counting sort.', '{"id": "non_comparative_sort"}', 'Counting sort counts occurrences of each value, achieving O(n+k) time where k is range.', 'hard'),
  ('What is topological sort?', '{"id": "directed_acyclic_graph_ordering"}', 'Topological sort orders vertices such that for every edge u to v, u comes before v in ordering.', 'hard')
) AS q(content, answer, explanation, difficulty);

-- ============================================
-- VERIFICATION QUERIES (Run these to verify data)
-- ============================================

-- Verify all tables were created
-- SELECT * FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

-- Verify subjects
-- SELECT COUNT(*) as total_subjects FROM subjects;
-- SELECT name, slug FROM subjects;

-- Verify questions by topic
-- SELECT 
--   topic, 
--   COUNT(*) as count, 
--   COUNT(CASE WHEN difficulty='easy' THEN 1 END) as easy,
--   COUNT(CASE WHEN difficulty='medium' THEN 1 END) as medium,
--   COUNT(CASE WHEN difficulty='hard' THEN 1 END) as hard
-- FROM questions 
-- GROUP BY topic 
-- ORDER BY topic;

-- Verify total questions per subject
-- SELECT s.name, s.slug, COUNT(q.id) as question_count
-- FROM subjects s
-- LEFT JOIN questions q ON q.subject_id = s.id
-- GROUP BY s.id, s.name, s.slug
-- ORDER BY s.name;

-- Quick count of all questions by topic
-- SELECT 'DBMS' as subject, COUNT(*) as question_count FROM questions WHERE topic = 'Database Fundamentals'
-- UNION ALL
-- SELECT 'OS', COUNT(*) FROM questions WHERE topic = 'Operating Systems'
-- UNION ALL
-- SELECT 'Networking', COUNT(*) FROM questions WHERE topic = 'Networking'
-- UNION ALL
-- SELECT 'Data Structures', COUNT(*) FROM questions WHERE topic = 'Data Structures'
-- UNION ALL
-- SELECT 'Algorithms', COUNT(*) FROM questions WHERE topic = 'Algorithms'
-- UNION ALL
-- SELECT 'TOTAL', COUNT(*) FROM questions;

