package com.lnt.library.repository;

import com.lnt.library.model.Member;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface MemberRepository extends JpaRepository<Member, Long> {

    /** q == null returns everything. Matches name, email or membership number. */
    @Query("""
            select m from Member m
            where :q is null
               or lower(m.fullName) like lower(concat('%', :q, '%'))
               or lower(m.email) like lower(concat('%', :q, '%'))
               or lower(m.membershipNumber) like lower(concat('%', :q, '%'))
            order by m.fullName""")
    List<Member> search(String q);

    long countByMemberStatus(Member.Status status);
}
