--
-- PostgreSQL database dump
--

\restrict wPfJ3KMHyDL4bvBGXCWXsh5KbpgaEQA7qdAh2JLUYDPoW0ZyURdtkEIxCBUot08

-- Dumped from database version 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)
-- Dumped by pg_dump version 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: ajt_demande(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.ajt_demande() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
INSERT INTO demande (id_user)
VALUES (NEW.id_user);
RETURN NEW;
END;
$$;


ALTER FUNCTION public.ajt_demande() OWNER TO postgres;

--
-- Name: ajt_membre(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.ajt_membre() RETURNS trigger
    LANGUAGE plpgsql
    AS $$ 
BEGIN
INSERT INTO membres (id_user, date_adhesion)
VALUES(NEW.id_user,NEW.date_decision);
RETURN NEW;
END;
$$;


ALTER FUNCTION public.ajt_membre() OWNER TO postgres;

--
-- Name: set_date_decision(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.set_date_decision() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
IF OLD.status = 'PENDING' AND NEW.status IN ('ACCEPTED','REJECTED')
THEN NEW.date_decision := CURRENT_TIMESTAMP;
ELSE RAISE EXCEPTION 'TRANSITION DE % VERS % IMPOSSIBLE',OLD.status,NEW.status;
END IF;
RETURN NEW;
END;
$$;


ALTER FUNCTION public.set_date_decision() OWNER TO postgres;

--
-- Name: verif_demande(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.verif_demande() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
IF NEW.status IS DISTINCT FROM 'PENDING' THEN RAISE EXCEPTION 'UNE NOUVELLE DEMANDE DOIT ETRE EN ATTENTE'; END IF;
RETURN NEW;
END;
$$;


ALTER FUNCTION public.verif_demande() OWNER TO postgres;

--
-- Name: verif_membre(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.verif_membre() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
IF NOT EXISTS ( SELECT 1 FROM demande WHERE id_user = NEW.id_user AND status = 'ACCEPTED')
THEN RAISE EXCEPTION 'UTILISATEUR % NON ACCEPTE',NEW.id_user;
END IF;
RETURN NEW;
END;
$$;


ALTER FUNCTION public.verif_membre() OWNER TO postgres;

--
-- Name: verif_staff(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.verif_staff() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
IF NOT EXISTS (SELECT 1 FROM membres WHERE id_user = NEW.id_user AND actif = TRUE) THEN RAISE EXCEPTION 'MEMBRE INACTIF OU INEXISTANT'; 
END IF;
IF NOT EXISTS( SELECT 1 FROM membre_roles WHERE id_user = NEW.id_user) THEN RAISE EXCEPTION 'MEMBRE SANS ROLE';
END IF;
RETURN NEW;
END;
$$;


ALTER FUNCTION public.verif_staff() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: comptes_staff; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.comptes_staff (
    id_user bigint NOT NULL,
    password_hash text NOT NULL,
    actif boolean DEFAULT true NOT NULL,
    date_creation timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    derniere_connexion timestamp with time zone
);


ALTER TABLE public.comptes_staff OWNER TO postgres;

--
-- Name: demande; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.demande (
    id_demande bigint NOT NULL,
    id_user bigint NOT NULL,
    status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    date_demande timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    date_decision timestamp with time zone,
    CONSTRAINT chk_demande_status CHECK (((((status)::text = 'PENDING'::text) AND (date_decision IS NULL)) OR (((status)::text = ANY ((ARRAY['ACCEPTED'::character varying, 'REJECTED'::character varying])::text[])) AND (date_decision IS NOT NULL) AND (date_decision >= date_demande))))
);


ALTER TABLE public.demande OWNER TO postgres;

--
-- Name: demande_id_demande_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.demande ALTER COLUMN id_demande ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.demande_id_demande_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: membre_roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.membre_roles (
    id_user bigint NOT NULL,
    id_role bigint NOT NULL,
    date_attribution timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.membre_roles OWNER TO postgres;

--
-- Name: membres; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.membres (
    id_user bigint NOT NULL,
    date_adhesion timestamp with time zone NOT NULL,
    actif boolean DEFAULT true NOT NULL
);


ALTER TABLE public.membres OWNER TO postgres;

--
-- Name: roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.roles (
    id_role bigint NOT NULL,
    nom_role character varying(50) NOT NULL
);


ALTER TABLE public.roles OWNER TO postgres;

--
-- Name: roles_id_role_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.roles ALTER COLUMN id_role ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.roles_id_role_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id_user bigint NOT NULL,
    cin character varying(20) NOT NULL,
    nom character varying(100) NOT NULL,
    prenom character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    num_tel character varying(20),
    date_creation timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: users_id_user_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.users ALTER COLUMN id_user ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.users_id_user_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Data for Name: comptes_staff; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.comptes_staff (id_user, password_hash, actif, date_creation, derniere_connexion) FROM stdin;
\.


--
-- Data for Name: demande; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.demande (id_demande, id_user, status, date_demande, date_decision) FROM stdin;
\.


--
-- Data for Name: membre_roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.membre_roles (id_user, id_role, date_attribution) FROM stdin;
\.


--
-- Data for Name: membres; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.membres (id_user, date_adhesion, actif) FROM stdin;
\.


--
-- Data for Name: roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.roles (id_role, nom_role) FROM stdin;
1	PRESIDENT
2	VICE-PRESIDENT
3	SECRETAIRE
4	TRESORIER
5	RESEAUX
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id_user, cin, nom, prenom, email, num_tel, date_creation) FROM stdin;
\.


--
-- Name: demande_id_demande_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.demande_id_demande_seq', 1, false);


--
-- Name: roles_id_role_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.roles_id_role_seq', 5, true);


--
-- Name: users_id_user_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.users_id_user_seq', 1, false);


--
-- Name: comptes_staff comptes_staff_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.comptes_staff
    ADD CONSTRAINT comptes_staff_pkey PRIMARY KEY (id_user);


--
-- Name: demande demande_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.demande
    ADD CONSTRAINT demande_pkey PRIMARY KEY (id_demande);


--
-- Name: membre_roles membre_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.membre_roles
    ADD CONSTRAINT membre_roles_pkey PRIMARY KEY (id_user, id_role);


--
-- Name: membres membres_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.membres
    ADD CONSTRAINT membres_pkey PRIMARY KEY (id_user);


--
-- Name: roles roles_nom_role_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_nom_role_key UNIQUE (nom_role);


--
-- Name: roles roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id_role);


--
-- Name: users users_cin_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_cin_key UNIQUE (cin);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id_user);


--
-- Name: uq_demande_pending; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX uq_demande_pending ON public.demande USING btree (id_user) WHERE ((status)::text = 'PENDING'::text);


--
-- Name: users trg_ajt_demande; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_ajt_demande AFTER INSERT ON public.users FOR EACH ROW EXECUTE FUNCTION public.ajt_demande();


--
-- Name: demande trg_ajt_membre; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_ajt_membre AFTER UPDATE OF status ON public.demande FOR EACH ROW WHEN ((((old.status)::text = 'PENDING'::text) AND ((new.status)::text = 'ACCEPTED'::text))) EXECUTE FUNCTION public.ajt_membre();


--
-- Name: demande trg_date_decision; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_date_decision BEFORE UPDATE OF status ON public.demande FOR EACH ROW WHEN (((old.status)::text IS DISTINCT FROM (new.status)::text)) EXECUTE FUNCTION public.set_date_decision();


--
-- Name: demande trg_verif_demande; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_verif_demande BEFORE INSERT ON public.demande FOR EACH ROW EXECUTE FUNCTION public.verif_demande();


--
-- Name: membres trg_verif_membre; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_verif_membre BEFORE INSERT OR UPDATE OF id_user ON public.membres FOR EACH ROW EXECUTE FUNCTION public.verif_membre();


--
-- Name: comptes_staff trg_verif_staff; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_verif_staff BEFORE INSERT OR UPDATE OF id_user ON public.comptes_staff FOR EACH ROW EXECUTE FUNCTION public.verif_staff();


--
-- Name: comptes_staff comptes_staff_id_user_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.comptes_staff
    ADD CONSTRAINT comptes_staff_id_user_fkey FOREIGN KEY (id_user) REFERENCES public.membres(id_user);


--
-- Name: demande fk_application_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.demande
    ADD CONSTRAINT fk_application_user FOREIGN KEY (id_user) REFERENCES public.users(id_user);


--
-- Name: membres fk_member_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.membres
    ADD CONSTRAINT fk_member_user FOREIGN KEY (id_user) REFERENCES public.users(id_user);


--
-- Name: membre_roles membre_roles_id_role_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.membre_roles
    ADD CONSTRAINT membre_roles_id_role_fkey FOREIGN KEY (id_role) REFERENCES public.roles(id_role);


--
-- Name: membre_roles membre_roles_id_user_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.membre_roles
    ADD CONSTRAINT membre_roles_id_user_fkey FOREIGN KEY (id_user) REFERENCES public.membres(id_user);


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT USAGE ON SCHEMA public TO japemsi_app;


--
-- Name: TABLE comptes_staff; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.comptes_staff TO japemsi_app;


--
-- Name: TABLE demande; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.demande TO japemsi_app;


--
-- Name: TABLE membre_roles; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.membre_roles TO japemsi_app;


--
-- Name: TABLE membres; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.membres TO japemsi_app;


--
-- Name: TABLE roles; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.roles TO japemsi_app;


--
-- Name: TABLE users; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.users TO japemsi_app;


--
-- PostgreSQL database dump complete
--

\unrestrict wPfJ3KMHyDL4bvBGXCWXsh5KbpgaEQA7qdAh2JLUYDPoW0ZyURdtkEIxCBUot08

