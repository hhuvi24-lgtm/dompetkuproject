-- ─────────────────────────────────────────────────────────
-- DompetKu — Supabase Schema
-- Jalankan di: Supabase Dashboard > SQL Editor > New Query
-- ─────────────────────────────────────────────────────────

-- 1. Profil user
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  wa_number TEXT,
  wa_apikey TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Grup keluarga
CREATE TABLE IF NOT EXISTS family_groups (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE DEFAULT upper(substr(md5(random()::text), 1, 8)),
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Anggota grup
CREATE TABLE IF NOT EXISTS group_members (
  group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

-- 4. Transaksi
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id),
  type TEXT CHECK (type IN ('income', 'expense')) NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL,
  description TEXT,
  date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Budget
CREATE TABLE IF NOT EXISTS budgets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  amount BIGINT NOT NULL CHECK (amount > 0),
  month TEXT NOT NULL,
  UNIQUE(group_id, category, month)
);

-- 6. Hutang
CREATE TABLE IF NOT EXISTS debts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id UUID REFERENCES family_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  total_amount BIGINT NOT NULL,
  remaining BIGINT NOT NULL,
  monthly_payment BIGINT NOT NULL,
  due_date TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────
-- Row Level Security
-- ─────────────────────────────────────────────────────────

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE debts ENABLE ROW LEVEL SECURITY;

-- Profiles: bisa lihat & edit profil sendiri
CREATE POLICY "profiles_self" ON profiles
  FOR ALL USING (id = auth.uid());

-- Profiles: anggota grup bisa lihat profil sesama anggota
CREATE POLICY "profiles_group_view" ON profiles
  FOR SELECT USING (
    id IN (
      SELECT gm.user_id FROM group_members gm
      WHERE gm.group_id IN (
        SELECT group_id FROM group_members WHERE user_id = auth.uid()
      )
    )
  );

-- Family groups: bisa lihat grup sendiri
CREATE POLICY "groups_member_view" ON family_groups
  FOR SELECT USING (
    id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
  );

-- Family groups: bisa buat grup baru
CREATE POLICY "groups_insert" ON family_groups
  FOR INSERT WITH CHECK (created_by = auth.uid());

-- Group members: bisa lihat sesama anggota
CREATE POLICY "members_view" ON group_members
  FOR SELECT USING (
    group_id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
  );

-- Group members: bisa insert (join grup)
CREATE POLICY "members_insert" ON group_members
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Transactions
CREATE POLICY "tx_group_access" ON transactions
  FOR ALL USING (
    group_id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
  );

-- Budgets
CREATE POLICY "budget_group_access" ON budgets
  FOR ALL USING (
    group_id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
  );

-- Debts
CREATE POLICY "debt_group_access" ON debts
  FOR ALL USING (
    group_id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
  );

-- ─────────────────────────────────────────────────────────
-- Trigger notifikasi WhatsApp via CallMeBot
-- PASTIKAN extension pg_net sudah diaktifkan dulu!
-- Database > Extensions > pg_net > Enable
-- ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION notify_wa_on_transaction()
RETURNS TRIGGER AS $$
DECLARE
  member RECORD;
  inserter_name TEXT;
  msg TEXT;
  encoded_msg TEXT;
BEGIN
  SELECT name INTO inserter_name FROM profiles WHERE id = NEW.user_id;

  msg := '💰 *DompetKu Update*' || chr(10) ||
         '👤 ' || coalesce(inserter_name, 'Anggota') || ' menambahkan transaksi' || chr(10) ||
         CASE WHEN NEW.type = 'income' THEN '📈 Pemasukan: +Rp ' ELSE '📉 Pengeluaran: -Rp ' END ||
         to_char(NEW.amount, 'FM999,999,999,999') || chr(10) ||
         '📂 ' || NEW.category ||
         CASE WHEN NEW.description IS NOT NULL AND NEW.description != ''
              THEN chr(10) || '📝 ' || NEW.description ELSE '' END || chr(10) ||
         '📅 ' || to_char(NEW.date, 'DD Mon YYYY');

  FOR member IN
    SELECT p.wa_number, p.wa_apikey
    FROM profiles p
    JOIN group_members gm ON p.id = gm.user_id
    WHERE gm.group_id = NEW.group_id
      AND p.id != NEW.user_id
      AND p.wa_number IS NOT NULL AND p.wa_number != ''
      AND p.wa_apikey IS NOT NULL AND p.wa_apikey != ''
  LOOP
    PERFORM net.http_get(
      url := 'https://api.callmebot.com/whatsapp.php?phone=' ||
             member.wa_number ||
             '&text=' || url_encode(msg) ||
             '&apikey=' || member.wa_apikey
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_new_transaction
  AFTER INSERT ON transactions
  FOR EACH ROW EXECUTE FUNCTION notify_wa_on_transaction();

-- Helper function untuk url encoding
CREATE OR REPLACE FUNCTION url_encode(data TEXT) RETURNS TEXT AS $$
  SELECT string_agg(
    CASE
      WHEN c ~ '[A-Za-z0-9\-._~]' THEN c
      ELSE '%' || upper(encode(c::bytea, 'hex'))
    END, ''
  )
  FROM regexp_split_to_table(data, '') AS c;
$$ LANGUAGE SQL IMMUTABLE;
